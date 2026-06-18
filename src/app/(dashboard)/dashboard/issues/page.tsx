import { KanbanBoard } from "@/components/board/KanbanBoard";

export const metadata = {
  title: "Issues — NexTask",
  description: "Kanban board for managing team issues and tasks",
};

export default function IssuesPage() {
  return (
    <div className="flex h-full flex-col">
      <KanbanBoard />
    </div>
  );
}
