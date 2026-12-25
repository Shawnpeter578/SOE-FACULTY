export function workspaceInitials(name: string, fallback: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase() || fallback;
}
