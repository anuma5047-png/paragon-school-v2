import { createFileRoute } from "@tanstack/react-router";
import AppShell from "@/components/AppShell";
import MemberList from "@/components/MemberList";

export const Route = createFileRoute("/students")({
  head: () => ({ meta: [{ title: "Students — Paragon Public High School" }] }),
  component: () => (
    <AppShell title="Students" subtitle="Add, edit, search, CSV export" back>
      <MemberList mode="STUDENT" />
    </AppShell>
  ),
});