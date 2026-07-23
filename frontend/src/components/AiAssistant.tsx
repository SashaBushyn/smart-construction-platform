import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { Modal } from "./Modal";
import { useParseFromText, useParseFromPhoto } from "../api/useAi";
import { useCreateStage } from "../api/useStages";
import { useCreateTask } from "../api/useTasks";
import type { AiDraft } from "../api/ai";
import type { Stage } from "../api/stages";
import { TASK_PRIORITIES, type TaskPriority } from "../api/tasks";
import { useSpeechRecognition } from "../lib/useSpeechRecognition";
import { imageToJpeg } from "../lib/imageToJpeg";
import { getApiErrorMessage } from "../lib/errors";

type Mode = "dictate" | "photo";

// Рядки чернетки в редагованому вигляді (include — чи створювати).
type EditableTask = {
  title: string;
  description: string;
  priority: TaskPriority;
  stage: string;
  include: boolean;
};
type EditableStage = { name: string; isNew: boolean; include: boolean };

const SPEECH_LANGS = [
  { code: "uk-UA", label: "Ukrainian" },
  { code: "en-US", label: "English" },
];

export function AiAssistant({
  projectId,
  stages,
  open,
  onClose,
  canCreateStages = true,
}: {
  projectId: number;
  stages: Stage[];
  open: boolean;
  onClose: () => void;
  // WORKER не може створювати етапи — тоді ховаємо нові стейджі й мапимо задачі
  // лише на наявні (або без етапу).
  canCreateStages?: boolean;
}) {
  const [mode, setMode] = useState<Mode>("dictate");
  const [lang, setLang] = useState("uk-UA");
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // Редагована чернетка (null, поки AI не згенерував).
  const [draftStages, setDraftStages] = useState<EditableStage[] | null>(null);
  const [draftTasks, setDraftTasks] = useState<EditableTask[] | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const speech = useSpeechRecognition(lang);

  const parseText = useParseFromText();
  const parsePhoto = useParseFromPhoto();
  const createStage = useCreateStage(projectId);
  const createTask = useCreateTask(projectId);

  const existingNames = useMemo(
    () => new Set(stages.map((s) => s.name.trim().toLowerCase())),
    [stages],
  );

  // Опції вибору стейджа для задачі: наявні + нові (включені) з чернетки.
  // Для WORKER (canCreateStages=false) — лише наявні.
  const stageOptions = useMemo(() => {
    const existing = stages.map((s) => s.name).filter((n) => n.trim());
    if (!canCreateStages) return existing;
    const newIncluded = (draftStages ?? [])
      .filter((s) => s.isNew && s.include)
      .map((s) => s.name);
    return Array.from(new Set([...existing, ...newIncluded])).filter((n) => n.trim());
  }, [stages, draftStages, canCreateStages]);

  function resetAll() {
    setDraftStages(null);
    setDraftTasks(null);
    setError(null);
    setPhoto(null);
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    setPhotoUrl(null);
    speech.reset();
  }

  function handleClose() {
    resetAll();
    onClose();
  }

  function loadDraft(draft: AiDraft) {
    setDraftStages(
      draft.stages.map((s) => ({
        name: s.name,
        isNew: !existingNames.has(s.name.trim().toLowerCase()),
        include: true,
      })),
    );
    setDraftTasks(
      draft.tasks.map((t) => ({
        ...t,
        // Для WORKER задачі на нові (неіснуючі) етапи скидаємо на "без етапу".
        stage:
          canCreateStages || existingNames.has(t.stage.trim().toLowerCase()) ? t.stage : "",
        include: true,
      })),
    );
  }

  function onPickPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setPhoto(file);
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    setPhotoUrl(file ? URL.createObjectURL(file) : null);
  }

  async function handleGenerate() {
    setError(null);
    try {
      if (mode === "dictate") {
        if (speech.listening) speech.stop();
        if (!speech.transcript.trim()) {
          setError("Dictate or type something first");
          return;
        }
        const draft = await parseText.mutateAsync({
          projectId,
          transcript: speech.transcript,
        });
        loadDraft(draft);
      } else {
        if (!photo) {
          setError("Choose a photo first");
          return;
        }
        // Перекодовуємо у JPEG (формат + стиснення); HEIC у Chrome не декодується.
        let jpeg: File;
        try {
          jpeg = await imageToJpeg(photo);
        } catch {
          setError("Couldn't read this image. Please upload a JPEG or PNG photo.");
          return;
        }
        const draft = await parsePhoto.mutateAsync({ projectId, image: jpeg });
        loadDraft(draft);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "AI assistant is unavailable. Check the API key and try again."));
    }
  }

  async function handleCreate() {
    if (!draftTasks) return;
    setError(null);
    setCreating(true);
    try {
      // 1. Мапа назва→id для наявних стейджів.
      const nameToId = new Map<string, number>();
      stages.forEach((s) => nameToId.set(s.name.trim().toLowerCase(), s.id));

      // 2. Які нові стейджі створити: включені нові + ті, на які посилаються включені задачі.
      const includedTasks = draftTasks.filter((t) => t.include && t.title.trim());
      const namesToCreate = new Set<string>();
      // Нові етапи створюємо лише коли це дозволено (менеджер).
      if (canCreateStages) {
        (draftStages ?? [])
          .filter((s) => s.isNew && s.include && s.name.trim())
          .forEach((s) => namesToCreate.add(s.name.trim()));
        includedTasks.forEach((t) => {
          const key = t.stage.trim().toLowerCase();
          if (t.stage.trim() && !nameToId.has(key)) namesToCreate.add(t.stage.trim());
        });
      }

      // 3. Створюємо нові стейджі й доповнюємо мапу.
      for (const name of namesToCreate) {
        const created = await createStage.mutateAsync({ name, status: "PLANNED" });
        nameToId.set(name.trim().toLowerCase(), created.id);
      }

      // 4. Створюємо задачі.
      for (const task of includedTasks) {
        const stageId = task.stage.trim() ? nameToId.get(task.stage.trim().toLowerCase()) ?? null : null;
        await createTask.mutateAsync({
          projectId,
          title: task.title.trim(),
          description: task.description.trim() || undefined,
          priority: task.priority,
          stageId,
        });
      }
      handleClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to create stages/tasks"));
    } finally {
      setCreating(false);
    }
  }

  const generating = parseText.isPending || parsePhoto.isPending;
  const hasDraft = draftTasks !== null;
  const includedCount = (draftTasks ?? []).filter((t) => t.include && t.title.trim()).length;

  return (
    <Modal open={open} onClose={handleClose} title="✨ AI assistant">
      {!hasDraft ? (
        <div className="ai-input">
          <div className="ai-tabs">
            <button
              type="button"
              className={mode === "dictate" ? "ai-tab active" : "ai-tab"}
              onClick={() => setMode("dictate")}
            >
              🎤 Dictate
            </button>
            <button
              type="button"
              className={mode === "photo" ? "ai-tab active" : "ai-tab"}
              onClick={() => setMode("photo")}
            >
              📷 Photo
            </button>
          </div>

          {mode === "dictate" ? (
            <div className="form">
              <div className="ai-dictate-controls">
                <label className="ai-lang">
                  Language
                  <select
                    value={lang}
                    onChange={(e) => setLang(e.target.value)}
                    disabled={speech.listening}
                    className="inline-select"
                  >
                    {SPEECH_LANGS.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </label>
                {speech.supported && (
                  <button
                    type="button"
                    className={speech.listening ? "button-danger" : "button-secondary"}
                    onClick={() => (speech.listening ? speech.stop() : speech.start())}
                  >
                    {speech.listening ? "⏹ Stop" : "🎤 Start dictation"}
                  </button>
                )}
              </div>

              {!speech.supported && (
                <p className="muted">
                  Speech recognition isn't available in this browser — type the notes below instead.
                </p>
              )}

              <textarea
                className="ai-transcript"
                rows={5}
                placeholder="Dictated (or typed) site notes will appear here…"
                value={speech.transcript}
                onChange={(e) => speech.setManualTranscript(e.target.value)}
              />
              {speech.error && <p className="form-error">{speech.error}</p>}
            </div>
          ) : (
            <div className="form">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={onPickPhoto}
                style={{ display: "none" }}
              />
              <button
                type="button"
                className="button-secondary"
                onClick={() => fileInputRef.current?.click()}
              >
                {photo ? "Change photo" : "📷 Choose photo"}
              </button>
              {photoUrl && <img src={photoUrl} alt="Preview" className="ai-photo-preview" />}
            </div>
          )}

          {error && <p className="form-error">{error}</p>}

          <div className="form-actions">
            <button type="button" onClick={handleGenerate} disabled={generating}>
              {generating ? "Analyzing…" : "Generate draft"}
            </button>
            <button type="button" className="button-secondary" onClick={handleClose}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="ai-review">
          <p className="muted">
            Review the suggestions, uncheck anything you don't want, then create them.
          </p>

          {canCreateStages && (draftStages ?? []).filter((s) => s.isNew).length > 0 && (
            <>
              <h4 className="ai-section-title">New stages</h4>
              <ul className="ai-stage-list">
                {(draftStages ?? []).map((s, i) =>
                  s.isNew ? (
                    <li key={`stage-${i}`}>
                      <label className="ai-check">
                        <input
                          type="checkbox"
                          checked={s.include}
                          onChange={(e) =>
                            setDraftStages((prev) =>
                              (prev ?? []).map((x, xi) =>
                                xi === i ? { ...x, include: e.target.checked } : x,
                              ),
                            )
                          }
                        />
                        <span className="ai-stage-badge">{s.name}</span>
                      </label>
                    </li>
                  ) : null,
                )}
              </ul>
            </>
          )}

          <h4 className="ai-section-title">Tasks</h4>
          {(draftTasks ?? []).length === 0 && (
            <p className="muted">No tasks were detected. Try again with more detail.</p>
          )}
          <ul className="ai-task-list">
            {(draftTasks ?? []).map((t, i) => (
              <li key={`task-${i}`} className={t.include ? "ai-task-row" : "ai-task-row disabled"}>
                <input
                  type="checkbox"
                  checked={t.include}
                  onChange={(e) =>
                    setDraftTasks((prev) =>
                      (prev ?? []).map((x, xi) =>
                        xi === i ? { ...x, include: e.target.checked } : x,
                      ),
                    )
                  }
                />
                <div className="ai-task-fields">
                  <input
                    className="ai-task-title"
                    value={t.title}
                    onChange={(e) =>
                      setDraftTasks((prev) =>
                        (prev ?? []).map((x, xi) =>
                          xi === i ? { ...x, title: e.target.value } : x,
                        ),
                      )
                    }
                  />
                  <div className="ai-task-meta">
                    <select
                      className="inline-select"
                      value={t.priority}
                      onChange={(e) =>
                        setDraftTasks((prev) =>
                          (prev ?? []).map((x, xi) =>
                            xi === i ? { ...x, priority: e.target.value as TaskPriority } : x,
                          ),
                        )
                      }
                    >
                      {TASK_PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          {p.charAt(0) + p.slice(1).toLowerCase()}
                        </option>
                      ))}
                    </select>
                    <select
                      className="inline-select"
                      value={t.stage}
                      onChange={(e) =>
                        setDraftTasks((prev) =>
                          (prev ?? []).map((x, xi) =>
                            xi === i ? { ...x, stage: e.target.value } : x,
                          ),
                        )
                      }
                    >
                      <option value="">— No stage —</option>
                      {stageOptions.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {error && <p className="form-error">{error}</p>}

          <div className="form-actions">
            <button type="button" onClick={handleCreate} disabled={creating || includedCount === 0}>
              {creating ? "Creating…" : `Create ${includedCount} task${includedCount === 1 ? "" : "s"}`}
            </button>
            <button type="button" className="button-secondary" onClick={resetAll}>
              Back
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
