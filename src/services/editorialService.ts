import demoEditorial from "../data/demoEditorial.json";
import { supabase, isBackendConfigured } from "../lib/supabaseClient";
import {
  homepageDefaults,
  normalizeHomepageSections,
} from "../data/siteDefaults";
import type { EditorialEntry, HomepageSettings, Video } from "../types/content";
import { supabaseService } from "./supabaseService";
import { readStorage } from "./storage";

export const editorialService = {
  async general(): Promise<Record<string, string> | null> {
    if (!isBackendConfigured) return null;
    const { data, error } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "general")
      .maybeSingle();
    if (error) throw error;
    return data?.value ?? null;
  },
  async homepage(): Promise<HomepageSettings> {
    if (!isBackendConfigured) return homepageDefaults;
    const { data, error } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "homepage")
      .maybeSingle();
    if (error) throw error;
    const settings = { ...homepageDefaults, ...data?.value };
    return {
      ...settings,
      sections: normalizeHomepageSections(settings.sections),
    };
  },
  async saveHomepage(settings: HomepageSettings) {
    const { error } = await supabase
      .from("site_settings")
      .upsert({
        key: "homepage",
        value: {
          ...settings,
          sections: normalizeHomepageSections(settings.sections),
        },
      });
    if (error) throw error;
  },
  async entries(
    kind?: EditorialEntry["kind"],
    admin = false,
  ): Promise<EditorialEntry[]> {
    if (!isBackendConfigured)
      return (demoEditorial as EditorialEntry[]).filter(
        (entry) =>
          (!kind || entry.kind === kind) &&
          (admin || entry.status === "published"),
      );
    let query = supabase
      .from("editorial_entries")
      .select("*")
      .order("created_at", { ascending: false });
    if (kind) query = query.eq("kind", kind);
    if (!admin) query = query.eq("status", "published");
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id,
      kind: r.kind,
      title: r.title,
      slug: r.slug,
      summary: r.summary,
      content: r.content,
      references: r.references ?? [],
      articleIds: r.article_ids ?? [],
      videoIds: r.video_ids ?? [],
      status: r.status,
      coverImage: r.cover_image,
    }));
  },
  async saveEntry(entry: EditorialEntry) {
    const { error } = await supabase.from("editorial_entries").upsert({
      id: entry.id,
      kind: entry.kind,
      title: entry.title,
      slug: entry.slug,
      summary: entry.summary,
      content: entry.content,
      references: entry.references,
      article_ids: entry.articleIds,
      video_ids: entry.videoIds,
      status: entry.status,
      cover_image: entry.coverImage || "",
    });
    if (error) throw error;
  },
  async saveVideo(video: Video) {
    if (!/^[A-Za-z0-9_-]{11}$/.test(video.youtubeId))
      throw new Error("Identificativo YouTube non valido.");
    const { error } = await supabase.from("videos").upsert({
      id: video.id,
      title: video.title,
      category: video.category,
      youtube_id: video.youtubeId,
      description: video.description,
      duration: video.duration,
      topics: video.topics,
      source: video.source || "recommended",
      channel: video.channel || "",
      preacher: video.preacher || "",
      reflection: video.reflection || "",
      featured: video.featured || false,
      related_article_ids: video.relatedArticleIds || [],
      playlist: video.playlist || "",
      status: video.status || "draft",
    });
    if (error) throw error;
  },
  async versions(articleId: string) {
    const { data, error } = await supabase
      .from("article_versions")
      .select("*")
      .eq("article_id", articleId)
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) throw error;
    return data ?? [];
  },
  async media() {
    const { data, error } = await supabase.storage.from("images").list("", {
      limit: 100,
      sortBy: { column: "created_at", order: "desc" },
    });
    if (error) throw error;
    return (data ?? [])
      .filter((f) => !f.name.startsWith("."))
      .map((f) => ({
        name: f.name,
        url: supabase.storage.from("images").getPublicUrl(f.name).data
          .publicUrl,
      }));
  },
  async importLocalArticles() {
    const items = readStorage<import("../types/content").Article[]>(
      "nsqpc_articles",
      [],
    );
    const existing = await supabaseService.getArticles();
    let imported = 0;
    for (const item of items) {
      if (existing.some((a) => a.slug === item.slug)) continue;
      await supabaseService.saveArticle({
        ...item,
        id: /^[0-9a-f]{8}-/i.test(item.id) ? item.id : crypto.randomUUID(),
      });
      imported++;
    }
    return imported;
  },
};
