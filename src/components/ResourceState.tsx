export function ResourceState({
  loading,
  error,
}: {
  loading?: boolean;
  error?: string;
}) {
  return error ? (
    <p role="alert" className="error-message">
      Impossibile caricare i contenuti. {error}
    </p>
  ) : loading ? (
    <p role="status" className="status-message">
      Caricamento…
    </p>
  ) : null;
}
