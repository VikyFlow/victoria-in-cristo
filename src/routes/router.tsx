import type { RouteObject } from "react-router-dom";
import { lazy } from "react";
import { Navigate } from "react-router-dom";
import { ProtectedRoute } from "./ProtectedRoute";
import { PublicLayout } from "../layouts/PublicLayout";

const AdminDashboardPage = lazy(() =>
  import("../admin/AdminDashboardPage").then((m) => ({
    default: m.AdminDashboardPage,
  })),
);
const BibleAdminPage = lazy(() =>
  import("../admin/BibleAdminPage").then((m) => ({
    default: m.BibleAdminPage,
  })),
);
const VideoSyncAdminPage = lazy(() =>
  import("../admin/VideoSyncAdminPage").then((m) => ({
    default: m.VideoSyncAdminPage,
  })),
);
const ArticleEditorPage = lazy(() =>
  import("../admin/ArticleEditorPage").then((m) => ({
    default: m.ArticleEditorPage,
  })),
);
const ArticlePage = lazy(() =>
  import("../pages/ArticlePage").then((m) => ({ default: m.ArticlePage })),
);
const BibleBookPage = lazy(() =>
  import("../pages/BibleBookPage").then((m) => ({ default: m.BibleBookPage })),
);
const BiblePage = lazy(() =>
  import("../pages/BiblePage").then((m) => ({ default: m.BiblePage })),
);
const BiblePracticalPage = lazy(() =>
  import("../pages/BiblePracticalPage").then((m) => ({
    default: m.BiblePracticalPage,
  })),
);
const BlogPage = lazy(() =>
  import("../pages/BlogPage").then((m) => ({ default: m.BlogPage })),
);
const FaithInActionPage = lazy(() =>
  import("../pages/FaithInActionPage").then((m) => ({
    default: m.FaithInActionPage,
  })),
);
const EditorialPage = lazy(() =>
  import("../pages/EditorialPages").then((m) => ({ default: m.EditorialPage })),
);
const JourneyPage = lazy(() =>
  import("../pages/EditorialPages").then((m) => ({ default: m.JourneyPage })),
);
const DiscoverJesusPage = lazy(() =>
  import("../pages/EditorialPages").then((m) => ({
    default: m.DiscoverJesusPage,
  })),
);
const SearchPage = lazy(() =>
  import("../pages/EditorialPages").then((m) => ({ default: m.SearchPage })),
);
const PrivacyPage = lazy(() =>
  import("../pages/EditorialPages").then((m) => ({ default: m.PrivacyPage })),
);
const NotFoundPage = lazy(() =>
  import("../pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage })),
);
const FaqPage = lazy(() =>
  import("../pages/FaqPage").then((m) => ({ default: m.FaqPage })),
);
const FeelingPage = lazy(() =>
  import("../pages/FeelingPage").then((m) => ({ default: m.FeelingPage })),
);
const HomePage = lazy(() =>
  import("../pages/HomePage").then((m) => ({ default: m.HomePage })),
);
const LoginPage = lazy(() =>
  import("../pages/LoginPage").then((m) => ({ default: m.LoginPage })),
);
const MyStoryPage = lazy(() =>
  import("../pages/MyStoryPage").then((m) => ({ default: m.MyStoryPage })),
);
const NewsletterPage = lazy(() =>
  import("../pages/NewsletterPage").then((m) => ({
    default: m.NewsletterPage,
  })),
);
const StartHerePage = lazy(() =>
  import("../pages/StartHerePage").then((m) => ({ default: m.StartHerePage })),
);
const UserDashboardPage = lazy(() =>
  import("../pages/UserDashboardPage").then((m) => ({
    default: m.UserDashboardPage,
  })),
);
const VideoDetailPage = lazy(() =>
  import("../pages/VideoDetailPage").then((m) => ({
    default: m.VideoDetailPage,
  })),
);
const VideosPage = lazy(() =>
  import("../pages/VideosPage").then((m) => ({ default: m.VideosPage })),
);

export const routes: RouteObject[] = [
  {
    element: <PublicLayout />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/blog", element: <BlogPage /> },
      { path: "/articoli", element: <BlogPage /> },
      { path: "/articoli/:slug", element: <ArticlePage /> },
      { path: "/come-ti-senti/:slug", element: <FeelingPage /> },
      { path: "/bibbia", element: <BiblePage /> },
      { path: "/bibbia/:bookSlug", element: <BibleBookPage /> },
      { path: "/bibbia/:bookSlug/:chapterNumber", element: <BibleBookPage /> },
      {
        path: "/bibbia/:bookSlug/:chapterNumber/:verseNumber",
        element: <BibleBookPage />,
      },
      { path: "/bibbia-pratica", element: <BiblePracticalPage /> },
      { path: "/percorsi", element: <EditorialPage kind="path" /> },
      { path: "/percorsi/:slug", element: <JourneyPage /> },
      { path: "/scopri-gesu", element: <DiscoverJesusPage /> },
      { path: "/ricerca", element: <SearchPage /> },
      { path: "/privacy", element: <PrivacyPage /> },
      { path: "/domande", element: <EditorialPage kind="question" /> },
      { path: "/domande/:slug", element: <EditorialPage kind="question" /> },
      { path: "/fede-in-azione", element: <FaithInActionPage /> },
      {
        path: "/fede-in-azione/:slug",
        element: <EditorialPage kind="action" />,
      },
      {
        path: "/testimonianze",
        element: <Navigate to="/fede-in-azione" replace />,
      },
      {
        path: "/testimonianze/la-mia-storia",
        element: <Navigate to="/la-mia-storia" replace />,
      },
      {
        path: "/testimonianze/:slug",
        element: <EditorialPage kind="testimony" />,
      },
      {
        path: "/piani-lettura",
        element: <EditorialPage kind="reading-plan" />,
      },
      {
        path: "/piani-lettura/:slug",
        element: <EditorialPage kind="reading-plan" />,
      },
      { path: "/video", element: <VideosPage /> },
      { path: "/video/:id", element: <VideoDetailPage /> },
      { path: "/la-mia-storia", element: <MyStoryPage /> },
      { path: "/newsletter", element: <NewsletterPage /> },
      { path: "/faq", element: <Navigate to="/domande" replace /> },
      {
        path: "/inizia-da-qui",
        element: <Navigate to="/scopri-gesu" replace />,
      },
      { path: "/login", element: <LoginPage /> },
      {
        element: <ProtectedRoute />,
        children: [{ path: "/area-utente", element: <UserDashboardPage /> }],
      },
      {
        element: <ProtectedRoute role="admin" />,
        children: [
          { path: "/admin", element: <AdminDashboardPage /> },
          { path: "/admin/gestione/:section", element: <AdminDashboardPage /> },
          { path: "/admin/articoli/:id", element: <ArticleEditorPage /> },
          { path: "/admin/bibbia", element: <BibleAdminPage /> },
          {
            path: "/admin/video-sync",
            element: <Navigate to="/admin/gestione/video" replace />,
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];
