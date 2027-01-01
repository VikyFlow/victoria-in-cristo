import { supabase, isBackendConfigured } from "../lib/supabaseClient";
import { authenticationMessage } from "../lib/authErrors";
import { contentService as localService } from "./contentService";
import { writeStorage } from "./storage";
import type {
  Article,
  Feeling,
  User,
  Video,
  LearningPath,
  NewsletterSubscriber,
} from "../types/content";
import { feelings as mockFeelings } from "../data/mockData";

// ------------------------------------------------------------------
// Se Supabase non è configurato usa localStorage come fallback
// ------------------------------------------------------------------
const isConfigured = () => isBackendConfigured;

// ------------------------------------------------------------------
// UTILS
// ------------------------------------------------------------------
const sessionKey = "nsqpc_session";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

export const supabaseService = {
  // ======================== AUTH ========================
  async login(email: string, password: string): Promise<User | null> {
    if (!isConfigured())
      throw new Error("Accesso disponibile solo con Supabase configurato.");

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw new Error(authenticationMessage(error));
    if (!data.user) return null;

    const { data: profile, error: profileError } = await supabase
      .from("users")
      .select("*")
      .eq("id", data.user.id)
      .single();

    if (profileError && profileError.code !== "PGRST116")
      throw new Error(
        "Il profilo non è disponibile. Verifica la configurazione del database prima di continuare.",
      );
    if (!profile) {
      const { data: newProfile, error: createProfileError } = await supabase
        .from("users")
        .insert([
          {
            id: data.user.id,
            name: data.user.email?.split("@")[0] ?? "Utente",
            email: data.user.email ?? "",
            role: "user",
          },
        ])
        .select()
        .single();

      if (createProfileError || !newProfile)
        throw new Error(
          "Accesso riuscito, ma il profilo non è disponibile. Verifica le migrazioni e i permessi del database.",
        );
      return mapUserFromDB(newProfile);
    }

    return mapUserFromDB(profile);
  },

  async register(
    name: string,
    email: string,
    password: string,
  ): Promise<User | null> {
    if (!isConfigured())
      throw new Error(
        "Registrazione disponibile solo con Supabase configurato.",
      );

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    if (error) throw new Error(authenticationMessage(error));
    if (!data.user) return null;

    if (!data.session)
      throw new Error(
        "Controlla la tua email e conferma l’account prima di accedere.",
      );
    const { data: profile, error: profileError } = await supabase
      .from("users")
      .select("*")
      .eq("id", data.user.id)
      .single();
    if (profileError) throw profileError;
    return mapUserFromDB(profile);
  },

  async getSession(): Promise<User | null> {
    if (!isConfigured()) return null;

    const { data } = await supabase.auth.getSession();
    if (!data.session) return null;

    const { data: profile } = await supabase
      .from("users")
      .select("*")
      .eq("id", data.session.user.id)
      .single();

    return profile ? mapUserFromDB(profile) : null;
  },

  async logout() {
    if (!isConfigured()) {
      writeStorage(sessionKey, null);
      return;
    }
    await supabase.auth.signOut();
  },

  async updateUser(user: User): Promise<User> {
    if (!isConfigured()) throw new Error("Database non configurato.");

    const { data, error } = await supabase
      .from("users")
      .update(mapUserForDB(user))
      .eq("id", user.id)
      .select()
      .single();

    if (error) throw error;
    return mapUserFromDB(data);
  },

  async getAllUsers(): Promise<User[]> {
    if (!isConfigured()) return [];

    const { data } = await supabase.from("users").select("*");
    return (data ?? []).map(mapUserFromDB);
  },

  // ======================== ARTICOLI ========================
  async getArticles(): Promise<Article[]> {
    if (!isConfigured()) return localService.getArticles();

    const { data, error } = await supabase
      .from("articles")
      .select("*")
      .order("published_at", { ascending: false });

    if (error) throw error;
    return (data ?? []).map(mapArticleFromDB);
  },

  async getPublishedArticles(): Promise<Article[]> {
    if (!isConfigured()) return localService.getPublishedArticles();

    const { data, error } = await supabase
      .from("articles")
      .select("*")
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false });

    if (error) throw error;
    return (data ?? []).map(mapArticleFromDB);
  },

  async getArticleBySlug(slug: string): Promise<Article | undefined> {
    if (!isConfigured()) return localService.getArticleBySlug(slug);

    const { data, error } = await supabase
      .from("articles")
      .select("*")
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .eq("slug", slug)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return data ? mapArticleFromDB(data) : undefined;
  },

  async saveArticle(article: Article): Promise<Article> {
    if (!isConfigured()) return localService.saveArticle(article);

    if (
      !article.title.trim() ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.slug)
    )
      throw new Error("Titolo e slug valido sono obbligatori.");
    const { data, error } = await supabase
      .from("articles")
      .upsert({ id: article.id, ...mapArticleForDB(article) })
      .select()
      .single();
    if (error) throw error;
    return mapArticleFromDB(data);
  },

  async deleteArticle(id: string) {
    if (!isConfigured()) return localService.deleteArticle(id);
    const { error } = await supabase
      .from("articles")
      .update({ status: "archived" })
      .eq("id", id);
    if (error) throw error;
  },

  // ======================== FEELINGS ========================
  async getFeelings(): Promise<Feeling[]> {
    if (!isConfigured()) return mockFeelings;

    const { data } = await supabase.from("feelings").select("*");
    return (data ?? []).map(mapFeelingFromDB);
  },

  // ======================== VIDEO ========================
  async getVideos(includeUnpublished = false): Promise<Video[]> {
    if (!isConfigured()) return localService.getVideos();

    let query = supabase
      .from("videos")
      .select("*")
      .order("created_at", { ascending: false });
    if (!includeUnpublished) query = query.eq("status", "published");
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map(mapVideoFromDB);
  },

  // ======================== PERCORSI ========================
  async getPaths(): Promise<LearningPath[]> {
    if (!isConfigured()) return localService.getPaths();

    const { data } = await supabase.from("learning_paths").select("*");
    return (data ?? []).map(mapPathFromDB);
  },

  // ======================== NEWSLETTER ========================
  async getSubscribers(): Promise<NewsletterSubscriber[]> {
    if (!isConfigured()) return localService.getSubscribers();

    const { data, error } = await supabase
      .from("newsletter_subscribers")
      .select("*");
    if (error) throw error;
    return (data ?? []).map(mapSubscriberFromDB);
  },

  async subscribe(
    name: string,
    email: string,
    consent: boolean,
  ): Promise<NewsletterSubscriber> {
    if (!consent || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new Error("Email e consenso sono obbligatori.");
    if (!isConfigured())
      throw new Error("Iscrizioni non disponibili in anteprima.");
    const response = await fetch("/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, consent }),
    });
    const result = await response
      .json()
      .catch(() => ({ error: "Servizio non disponibile." }));
    if (!response.ok)
      throw new Error(result.error || "Iscrizione non riuscita.");
    return {
      id: "",
      name,
      email,
      consent,
      createdAt: new Date().toISOString(),
    };
  },

  // ======================== STORAGE (immagini) ========================
  async uploadImage(file: File, bucket = "images"): Promise<string | null> {
    if (!isConfigured())
      throw new Error("Upload persistente richiede Supabase.");
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 8 * 1024 * 1024
    )
      throw new Error("Scegli JPEG, PNG o WebP fino a 8 MB.");

    const ext = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    }[file.type];
    const fileName = `${crypto.randomUUID()}.${ext}`;
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (error || !data) {
      console.error("[Supabase] Upload error:", error);
      return null;
    }

    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(data.path);
    return urlData.publicUrl;
  },

  async deleteImage(path: string, bucket = "images") {
    if (!isConfigured()) return;
    await supabase.storage.from(bucket).remove([path]);
  },
};

// ======================== MAPPER ========================
function mapUserFromDB(row: Row): User {
  return {
    id: row.id as string,
    name: row.name as string,
    email: row.email as string,
    password: "",
    role: row.role as "user" | "admin",
    favoriteArticleIds: (row.favorite_article_ids ?? []) as string[],
    favoriteVerseIds: (row.favorite_verse_ids ?? []) as string[],
    favoriteVideoIds: (row.favorite_video_ids ?? []) as string[],
    startedPathIds: (row.started_path_ids ?? []) as string[],
    newsletter: (row.newsletter ?? false) as boolean,
  };
}

function mapUserForDB(user: User): Row {
  return {
    name: user.name,
    email: user.email,
    favorite_article_ids: user.favoriteArticleIds,
    favorite_verse_ids: user.favoriteVerseIds,
    favorite_video_ids: user.favoriteVideoIds,
    started_path_ids: user.startedPathIds,
    newsletter: user.newsletter,
  };
}

function mapArticleFromDB(row: Row): Article {
  return {
    id: row.id as string,
    authorName: row.author_name ?? "Victoria in Cristo",
    coverAlt: row.cover_alt ?? "",
    title: row.title as string,
    slug: row.slug as string,
    seoDescription: (row.seo_description ?? "") as string,
    category: (row.category ?? "") as string,
    tags: (row.tags ?? []) as string[],
    coverImage: (row.cover_image ?? "") as string,
    content: (row.content ?? "") as string,
    keyVerse: (row.key_verse ?? "") as string,
    practicalApplication: (row.practical_application ?? "") as string,
    prayer: (row.prayer ?? "") as string,
    status: (row.status ?? "draft") as "draft" | "published",
    publishedAt: (row.published_at ?? new Date().toISOString()) as string,
    readingTime: (row.reading_time ?? "") as string,
  };
}

function mapArticleForDB(article: Article): Row {
  return {
    title: article.title,
    slug: article.slug,
    author_name: article.authorName || "Victoria in Cristo",
    cover_alt: article.coverAlt || "",
    seo_description: article.seoDescription,
    category: article.category,
    tags: article.tags,
    cover_image: article.coverImage,
    content: article.content,
    key_verse: article.keyVerse,
    practical_application: article.practicalApplication,
    prayer: article.prayer,
    status: article.status,
    published_at: new Date(article.publishedAt).toISOString(),
    reading_time: article.readingTime,
  };
}

function mapFeelingFromDB(row: Row): Feeling {
  return {
    id: row.id as string,
    label: row.label as string,
    slug: row.slug as string,
    summary: (row.summary ?? "") as string,
    verses: (row.verses ?? []) as string[],
    explanation: (row.explanation ?? "") as string,
    prayer: (row.prayer ?? "") as string,
    action: (row.action ?? "") as string,
    recommendedArticleIds: (row.recommended_article_ids ?? []) as string[],
    recommendedVideoIds: (row.recommended_video_ids ?? []) as string[],
  };
}

function mapVideoFromDB(row: Row): Video {
  return {
    publishedAt: row.created_at,
    source: row.source ?? "recommended",
    channel: row.channel ?? "",
    preacher: row.preacher ?? "",
    reflection: row.reflection ?? "",
    featured: row.featured ?? false,
    relatedArticleIds: row.related_article_ids ?? [],
    playlist: row.playlist ?? "",
    status: row.status ?? "published",
    id: row.id as string,
    title: row.title as string,
    category: (row.category ?? "") as string,
    youtubeId: row.youtube_id as string,
    description: (row.description ?? "") as string,
    duration: (row.duration ?? "") as string,
    topics: (row.topics ?? []) as string[],
  };
}

function mapPathFromDB(row: Row): LearningPath {
  return {
    id: row.id as string,
    title: row.title as string,
    slug: row.slug as string,
    description: (row.description ?? "") as string,
    coverImage: (row.cover_image ?? "") as string,
    lessons: (row.lessons ?? []) as {
      id: string;
      title: string;
      duration: string;
    }[],
  };
}

function mapSubscriberFromDB(row: Row): NewsletterSubscriber {
  return {
    id: row.id as string,
    name: row.name as string,
    email: row.email as string,
    consent: (row.consent ?? false) as boolean,
    createdAt: (row.created_at ?? "") as string,
  };
}
