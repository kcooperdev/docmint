"use client";

import { useState, useCallback } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { ReadmeSection } from "@/lib/readme-generator";
import {
  GripVertical,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Trash2,
  ChevronDown,
  ChevronUp,
  Pencil,
  Check,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface BlockItemProps {
  section: ReadmeSection;
  onToggleLock: (id: string) => void;
  onToggleEnabled: (id: string) => void;
  onUpdateContent: (id: string, content: string) => void;
  onRemove: (id: string) => void;
  isDragging?: boolean;
}

function BlockItem({
  section,
  onToggleLock,
  onToggleEnabled,
  onUpdateContent,
  onRemove,
  isDragging,
}: BlockItemProps) {
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(section.content);

  const { attributes, listeners, setNodeRef, transform, transition, isSorting } = useSortable({
    id: section.id,
    disabled: section.locked,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const handleSaveEdit = () => {
    onUpdateContent(section.id, editContent);
    setEditing(false);
  };

  const handleCancelEdit = () => {
    setEditContent(section.content);
    setEditing(false);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "block-editor-item rounded-lg border transition-colors duration-100",
        section.enabled
          ? "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
          : "border-[var(--border)] bg-transparent opacity-50",
        isDragging && "opacity-30",
        isSorting && "z-50"
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2.5">
        {/* Drag handle */}
        <button
          {...attributes}
          {...listeners}
          className={cn(
            "text-[var(--muted)] hover:text-white transition-colors cursor-grab active:cursor-grabbing",
            section.locked && "cursor-not-allowed opacity-30"
          )}
          disabled={section.locked}
        >
          <GripVertical size={16} />
        </button>

        {/* Title */}
        <span
          className={cn(
            "flex-1 text-xs truncate",
            section.enabled ? "text-[var(--fg)]" : "text-[var(--muted)]"
          )}
        >
          {section.title}
        </span>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setEditing(!editing)}
            disabled={section.locked || !section.enabled}
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-white hover:bg-white/5 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            title="Edit content"
          >
            <Pencil size={13} />
          </button>

          <button
            onClick={() => onToggleLock(section.id)}
            className={cn(
              "p-1.5 rounded-lg transition-colors",
              section.locked
                ? "text-[var(--accent)] hover:text-[var(--fg)]"
                : "text-[var(--muted)] hover:text-[var(--fg)] hover:bg-white/5"
            )}
            title={section.locked ? "Unlock section" : "Lock section"}
          >
            {section.locked ? <Lock size={13} /> : <Unlock size={13} />}
          </button>

          <button
            onClick={() => onToggleEnabled(section.id)}
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-white hover:bg-white/5 transition-colors"
            title={section.enabled ? "Hide section" : "Show section"}
          >
            {section.enabled ? <Eye size={13} /> : <EyeOff size={13} />}
          </button>

          <button
            onClick={() => setExpanded(!expanded)}
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-white hover:bg-white/5 transition-colors"
          >
            {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>

          <button
            onClick={() => onRemove(section.id)}
            disabled={section.locked}
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            title="Remove section"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

        {/* Expanded content / editor */}
      {(expanded || editing) && (
        <div className="border-t border-[var(--border)] p-3">
          {editing ? (
            <div className="space-y-3">
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="w-full h-48 bg-[var(--background)] text-[var(--muted)] text-xs font-mono p-3 rounded-lg border border-[var(--border)] focus:outline-none focus:border-[var(--mint)] resize-none"
                spellCheck={false}
              />
              <div className="flex gap-2">
                <button
                  onClick={handleSaveEdit}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-black text-xs font-semibold hover:opacity-90 transition-opacity"
                >
                  <Check size={12} />
                  Save
                </button>
                <button
                  onClick={handleCancelEdit}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 text-[var(--muted)] text-xs hover:text-white transition-colors"
                >
                  <X size={12} />
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <pre className="text-xs text-[var(--muted)] font-mono whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto">
              {section.content}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}

interface BlockEditorProps {
  sections: ReadmeSection[];
  onChange: (sections: ReadmeSection[]) => void;
}

export default function BlockEditor({ sections, onChange }: BlockEditorProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    if (over && active.id !== over.id) {
      const oldIndex = sections.findIndex((s) => s.id === active.id);
      const newIndex = sections.findIndex((s) => s.id === over.id);
      onChange(arrayMove(sections, oldIndex, newIndex));
    }
  };

  const handleToggleLock = useCallback(
    (id: string) => {
      onChange(sections.map((s) => (s.id === id ? { ...s, locked: !s.locked } : s)));
    },
    [sections, onChange]
  );

  const handleToggleEnabled = useCallback(
    (id: string) => {
      onChange(sections.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)));
    },
    [sections, onChange]
  );

  const handleUpdateContent = useCallback(
    (id: string, content: string) => {
      onChange(sections.map((s) => (s.id === id ? { ...s, content } : s)));
    },
    [sections, onChange]
  );

  const handleRemove = useCallback(
    (id: string) => {
      onChange(sections.filter((s) => s.id !== id));
    },
    [sections, onChange]
  );

  const activeSection = sections.find((s) => s.id === activeId);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">
          {sections.map((section) => (
            <BlockItem
              key={section.id}
              section={section}
              onToggleLock={handleToggleLock}
              onToggleEnabled={handleToggleEnabled}
              onUpdateContent={handleUpdateContent}
              onRemove={handleRemove}
              isDragging={section.id === activeId}
            />
          ))}
        </div>
      </SortableContext>

      <DragOverlay>
        {activeSection && (
          <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 opacity-90">
            <span className="text-sm font-medium text-white">{activeSection.title}</span>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
