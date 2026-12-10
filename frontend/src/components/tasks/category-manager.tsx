"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import { api } from "@/lib/api";
import type { Category } from "@/lib/types";

type Props = {
  categories: Category[];
  onChange: (categories: Category[]) => void;
  onDeleted: (categoryId: string) => void; // so the page can unassign its local tasks
  onClose: () => void;
};

const inputCls =
  "min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500";

export function CategoryManager({
  categories,
  onChange,
  onDeleted,
  onClose,
}: Props) {
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);

  const sorted = (list: Category[]) =>
    [...list].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
    );

  async function add(e: FormEvent) {
    e.preventDefault();
    const value = name.trim();
    if (!value) return;
    setBusy(true);
    try {
      const created = await api<Category>("/categories", {
        body: { name: value },
      });
      onChange(sorted([...categories, created]));
      setName("");
      toast.success("Category added");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not add the category",
      );
    } finally {
      setBusy(false);
    }
  }

  async function saveRename(id: string) {
    const value = editName.trim();
    if (!value) return;
    setBusy(true);
    try {
      const updated = await api<Category>(`/categories/${id}`, {
        method: "PATCH",
        body: { name: value },
      });
      onChange(sorted(categories.map((c) => (c._id === id ? updated : c))));
      setEditingId(null);
      toast.success("Category renamed");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not rename the category",
      );
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      await api(`/categories/${deleting._id}`, { method: "DELETE" });
      onChange(categories.filter((c) => c._id !== deleting._id));
      onDeleted(deleting._id);
      toast.success("Category deleted");
      setDeleting(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not delete the category",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Modal title="Manage categories" onClose={onClose}>
        <form onSubmit={add} className="mb-4 flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New category (e.g. Work, Study)"
            maxLength={40}
            className={inputCls}
          />
          <button
            type="submit"
            disabled={busy || !name.trim()}
            className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            Add
          </button>
        </form>

        {categories.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-500">
            No categories yet. Add one above.
          </p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {categories.map((c) => (
              <li key={c._id} className="flex items-center gap-2 py-2">
                {editingId === c._id ? (
                  <>
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      maxLength={40}
                      autoFocus
                      className={inputCls}
                    />
                    <button
                      onClick={() => saveRename(c._id)}
                      disabled={busy}
                      className="text-sm font-medium text-blue-600 hover:underline"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="text-sm text-gray-500 hover:underline"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 break-words text-sm">{c.name}</span>
                    <button
                      onClick={() => {
                        setEditingId(c._id);
                        setEditName(c.name);
                      }}
                      className="text-sm text-blue-600 hover:underline"
                    >
                      Rename
                    </button>
                    <button
                      onClick={() => setDeleting(c)}
                      className="text-sm text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </Modal>

      {deleting && (
        <ConfirmDialog
          title="Delete category?"
          message={`"${deleting.name}" will be deleted. Its tasks will not be deleted; they will become uncategorized.`}
          loading={busy}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </>
  );
}
