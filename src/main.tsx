import React, { Suspense } from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider, createBrowserRouter } from "react-router-dom";
import { AuthProvider } from "./auth/AuthProvider";
import { routes } from "./routes/router";
import "./styles.css";
import "./styles/marketing.css";
import { bibleService } from "./services/bibleService";
import { ResourceProvider } from "./hooks/useResource";

if (window.__PUBLIC_DATA__?.bibleDataset)
  bibleService.setServerDataset(window.__PUBLIC_DATA__.bibleDataset as never);
const router = createBrowserRouter(routes);
const app = (
  <React.StrictMode>
    <ResourceProvider value={window.__PUBLIC_DATA__ || {}}>
      <AuthProvider>
        <Suspense
          fallback={
            <p className="wrap section" role="status">
              Caricamento…
            </p>
          }
        >
          <RouterProvider router={router} />
        </Suspense>
      </AuthProvider>
    </ResourceProvider>
  </React.StrictMode>
);

const root = document.getElementById("root")!;
if (root.hasChildNodes()) ReactDOM.hydrateRoot(root, app);
else ReactDOM.createRoot(root).render(app);
