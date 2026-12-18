import { useState, type FormEvent } from "react";
import {
  PROJECT_CONTACT_TYPES,
  type ProjectContact,
  type ProjectContactType,
} from "../api/contacts";
import {
  useCreateProjectContact,
  useDeleteProjectContact,
  useProjectContacts,
  useUpdateProjectContact,
} from "../api/useContacts";
import { getApiErrorMessage } from "../lib/errors";
import { Modal } from "./Modal";

const CONTACT_TYPE_LABELS: Record<ProjectContactType, string> = {
  CLIENT: "Client",
  GENERAL_CONTRACTOR: "General contractor",
  BILLING: "Billing",
  OTHER: "Other",
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function ProjectContactsSection({ projectId }: { projectId: number }) {
  const contactsQuery = useProjectContacts(projectId);
  const createContact = useCreateProjectContact(projectId);
  const updateContact = useUpdateProjectContact(projectId);
  const deleteContact = useDeleteProjectContact(projectId);
  const contacts = contactsQuery.data ?? [];

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectContact | null>(null);
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [type, setType] = useState<ProjectContactType>("CLIENT");
  const [primary, setPrimary] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleting, setDeleting] = useState<ProjectContact | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function openCreate() {
    setEditing(null);
    setName("");
    setCompanyName("");
    setEmail("");
    setPhone("");
    setType("CLIENT");
    setPrimary(contacts.length === 0);
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(contact: ProjectContact) {
    setEditing(contact);
    setName(contact.name);
    setCompanyName(contact.companyName ?? "");
    setEmail(contact.email);
    setPhone(contact.phone ?? "");
    setType(contact.type);
    setPrimary(contact.primary);
    setFormError(null);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const input = {
      name,
      companyName: companyName || undefined,
      email,
      phone: phone || undefined,
      type,
      primary,
    };
    try {
      if (editing) {
        await updateContact.mutateAsync({ contactId: editing.id, input });
      } else {
        await createContact.mutateAsync(input);
      }
      closeForm();
    } catch (error) {
      setFormError(getApiErrorMessage(error, "Failed to save project contact"));
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    setDeleteError(null);
    try {
      await deleteContact.mutateAsync(deleting.id);
      setDeleting(null);
    } catch (error) {
      setDeleteError(getApiErrorMessage(error, "Failed to delete project contact"));
    }
  }

  const saving = createContact.isPending || updateContact.isPending;

  return (
    <section className="project-contacts-section">
      <div className="section-heading">
        <div>
          <h2>Project contacts</h2>
          <p className="muted">{contacts.length} {contacts.length === 1 ? "contact" : "contacts"}</p>
        </div>
        <button type="button" onClick={openCreate}>Add contact</button>
      </div>

      {contactsQuery.isLoading && <p className="muted">Loading contacts…</p>}
      {contactsQuery.isError && <p className="form-error">Failed to load project contacts.</p>}
      {!contactsQuery.isLoading && !contactsQuery.isError && contacts.length === 0 && (
        <div className="contacts-empty muted">No project contacts.</div>
      )}

      {contacts.length > 0 && (
        <div className="contact-grid">
          {contacts.map((contact) => (
            <article className="contact-card" key={contact.id}>
              <div className="contact-card-header">
                <span className="contact-avatar" aria-hidden="true">{initials(contact.name)}</span>
                <div className="contact-identity">
                  <div className="contact-name-row">
                    <h3>{contact.name}</h3>
                    {contact.primary && <span className="contact-primary-badge">Primary</span>}
                  </div>
                  <span className="contact-type">{CONTACT_TYPE_LABELS[contact.type]}</span>
                </div>
              </div>

              <dl className="contact-details">
                {contact.companyName && <div><dt>Company</dt><dd>{contact.companyName}</dd></div>}
                <div><dt>Email</dt><dd><a href={`mailto:${contact.email}`}>{contact.email}</a></dd></div>
                {contact.phone && <div><dt>Phone</dt><dd><a href={`tel:${contact.phone}`}>{contact.phone}</a></dd></div>}
              </dl>

              <div className="contact-actions">
                <button type="button" className="button-secondary" onClick={() => openEdit(contact)}>
                  Edit
                </button>
                <button
                  type="button"
                  className="link-button danger"
                  onClick={() => {
                    setDeleteError(null);
                    setDeleting(contact);
                  }}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={formOpen} onClose={closeForm} title={editing ? "Edit contact" : "Add contact"}>
        <form className="form" onSubmit={handleSubmit}>
          <label>
            Full name
            <input value={name} onChange={(event) => setName(event.target.value)} required autoFocus />
          </label>
          <label>
            Company
            <input value={companyName} onChange={(event) => setCompanyName(event.target.value)} />
          </label>
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Phone
            <input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
          </label>
          <label>
            Contact type
            <select value={type} onChange={(event) => setType(event.target.value as ProjectContactType)}>
              {PROJECT_CONTACT_TYPES.map((contactType) => (
                <option value={contactType} key={contactType}>{CONTACT_TYPE_LABELS[contactType]}</option>
              ))}
            </select>
          </label>
          <label className="contact-primary-toggle">
            <input
              type="checkbox"
              checked={primary}
              onChange={(event) => setPrimary(event.target.checked)}
            />
            <span>Primary contact</span>
          </label>
          {formError && <p className="form-error">{formError}</p>}
          <div className="form-actions">
            <button type="submit" disabled={saving}>{saving ? "Saving…" : "Save contact"}</button>
            <button type="button" className="button-secondary" onClick={closeForm}>Cancel</button>
          </div>
        </form>
      </Modal>

      <Modal open={deleting != null} onClose={() => setDeleting(null)} title="Delete contact">
        <div className="form">
          <p>Delete {deleting?.name} from this project?</p>
          {deleteError && <p className="form-error">{deleteError}</p>}
          <div className="form-actions">
            <button
              type="button"
              className="button-danger"
              onClick={handleDelete}
              disabled={deleteContact.isPending}
            >
              {deleteContact.isPending ? "Deleting…" : "Delete"}
            </button>
            <button type="button" className="button-secondary" onClick={() => setDeleting(null)}>
              Cancel
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
