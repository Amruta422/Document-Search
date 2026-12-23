
"use client";

import { useEffect, useState } from "react";

interface Document {
  _id: unknown;
  document_name?: string;
  filename: string;
  content_type: string;
  file_id: unknown;
}

const getDocumentName = (document: Document) => {
  if (document.document_name) {
    return document.document_name;
  }

  return document.filename
    .replace(/\.[^/.]+$/, "")
    .replace(/[_-]+/g, " ")
    .trim();
};

export default function Home() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  // Get short document name
 // Get document display name
const getDisplayName = (filename: string) => {
  const name = filename
    .replace(/\.[^/.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return name || "Untitled Document";
};
  // Fetch documents from backend
  const fetchDocuments = async () => {
    setLoading(true);
    setError("");

    try {
      const url = search.trim()
        ? `http://localhost:8000/api/documents/search?name=${encodeURIComponent(search)}`
        : "http://localhost:8000/api/documents";

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Failed to fetch documents");
      }

      const data = await response.json();
      setDocuments(data);
    } catch {
      setError("Unable to connect to the backend.");
    } finally {
      setLoading(false);
    }
  };

  // Search documents
  useEffect(() => {
    fetchDocuments();
  }, [search]);

  // Upload documents
  const handleUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;

    if (!files || files.length === 0) return;

    setUploading(true);
    setMessage("");
    setError("");

    try {
      const formData = new FormData();

      Array.from(files).forEach((file) => {
        formData.append("files", file);
      });

      const response = await fetch(
        "http://localhost:8000/api/documents/upload",
        {
          method: "POST",
          body: formData,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Upload failed");
      }

      setMessage(
        `${result.uploaded_files.length} document(s) uploaded successfully!`
      );

      await fetchDocuments();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Upload failed"
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 text-gray-800">

      {/* Top Navbar */}
      <nav className="flex h-16 items-center justify-between border-b border-gray-200 bg-white px-6 shadow-sm">

        <div className="flex items-center gap-3">
          <span className="text-xl text-gray-500">☰</span>

          <h1 className="text-lg font-bold text-gray-900">
            Optima Technologies
          </h1>
        </div>

        <div className="hidden text-sm text-gray-500 sm:block">
          Document Management
        </div>

      </nav>

      {/* Sidebar and Main Content */}
      <div className="flex min-h-[calc(100vh-4rem)]">

        {/* Left Sidebar */}
        <aside className="w-64 shrink-0 border-r border-gray-200 bg-white">

          <nav className="p-3">
            <div className="flex items-center gap-3 rounded-lg border-l-4 border-orange-600 bg-orange-50 px-3 py-3 text-sm font-semibold text-orange-700">
              <span>Documents</span>
            </div>
          </nav>

        </aside>

        {/* Right Side - Documents */}
        <section className="min-w-0 flex-1 p-5 md:p-8">

          {/* Page Heading */}
          <div className="mb-7">

            <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
              <span>Workspace</span>
              <span>›</span>
              <span className="font-semibold text-orange-600">
                Documents
              </span>
            </div>

            <h2 className="text-2xl font-bold text-gray-900">
              Documents
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Manage and search your stored documents.
            </p>

          </div>

        
{/* Search and Import */}
<div className="mb-6 flex flex-col gap-4 sm:flex-row">

  {/* Search */}
  <div className="flex-1">
    <input
      type="text"
      placeholder="Search documents by name..."
      value={search}
      onChange={(e) => setSearch(e.target.value)}
      className="w-full rounded-lg border border-gray-300 bg-white p-3.5 text-sm shadow-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
    />
  </div>

  {/* Import Documents */}
  <button
    type="button"
    onClick={() => window.location.href = "/import"}
    className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-orange-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700"
  >
    + Import Documents
  </button>

</div>

          {/* Success Message */}
          {message && (
            <p className="mb-4 rounded-lg bg-green-100 p-3 text-sm text-green-700">
              {message}
            </p>
          )}

          {/* Error Message */}
          {error && (
            <p className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {/* Document List Heading */}
          <div className="mb-4 flex items-center justify-between">

            <h3 className="text-lg font-semibold text-gray-900">
              All Documents
            </h3>

            <span className="text-sm text-gray-500">
              {documents.length} documents
            </span>

          </div>

          {/* Loading */}
          {loading && (
            <div className="rounded-lg bg-white p-8 text-center text-gray-500">
              Loading documents...
            </div>
          )}

          {/* Display Documents */}
          {!loading && !error && (
            documents.length === 0 ? (

              <div className="rounded-xl border border-gray-200 bg-white p-12 text-center text-gray-500 shadow-sm">

                <p className="font-medium">
                  No documents found.
                </p>

                <p className="mt-1 text-sm">
                  Import documents to see them here.
                </p>

              </div>

            ) : (

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

                {documents.map((document, index) => (

                  <div
                    key={`${document.filename}-${index}`}
                    className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                  >

                    <h3 className="break-words text-sm font-semibold text-gray-800">
                      {getDocumentName(document)}
                    </h3>

                  </div>

                ))}

              </div>

            )
          )}

        </section>

      </div>

    </main>
  );
}
