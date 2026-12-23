
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ImportDocument() {
  const router = useRouter();

  const [documentName, setDocumentName] = useState("");
  const [description, setDescription] = useState("");
  const [documentType, setDocumentType] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!documentName.trim() || !description.trim() || !documentType || !file) {
      setError("Please fill in all fields and select a file.");
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();

      formData.append("document_name", documentName);
      formData.append("description", description);
      formData.append("document_type", documentType);
      formData.append("file", file);

      const response = await fetch(
        "http://localhost:8000/api/documents/import",
        {
          method: "POST",
          body: formData,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Document import failed");
      }

      setMessage(
        `Document imported successfully! ID: ${result.document_id}`
      );

      setTimeout(() => {
        router.push("/");
      }, 2000);

    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 p-5 md:p-10">

      <div className="mx-auto max-w-2xl">

        {/* Header */}
        <div className="mb-6">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="mb-4 text-sm font-medium text-orange-600 hover:text-orange-700"
          >
            ← Back to Documents
          </button>

          <h1 className="text-2xl font-bold text-gray-900">
            Import Document
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Enter document information and upload your file.
          </p>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
        >

          {/* Document Name */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Document Name *
            </label>

            <input
              type="text"
              value={documentName}
              onChange={(e) => setDocumentName(e.target.value)}
              placeholder="Enter document name"
              className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Description *
            </label>

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter document description"
              rows={4}
              className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
              required
            />
          </div>

          {/* Document Type */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Document Type *
            </label>

            <select
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
              required
            >
              <option value="">Select document type</option>
              <option value="PDF">PDF</option>
              <option value="Word">Word</option>
              <option value="Excel">Excel</option>
              <option value="Text">Text</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* Upload File */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Upload File *
            </label>

            <input
              type="file"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full rounded-lg border border-gray-300 p-3 text-sm"
              required
            />

            {file && (
              <p className="mt-2 text-sm text-green-600">
                Selected file: {file.name}
              </p>
            )}
          </div>

          {/* Success Message */}
          {message && (
            <p className="rounded-lg bg-green-100 p-3 text-sm text-green-700">
              {message}
            </p>
          )}

          {/* Error Message */}
          {error && (
            <p className="rounded-lg bg-red-100 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-orange-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Uploading..." : "Submit Document"}
          </button>

        </form>

      </div>

    </main>
  );
}
