export type DeanActivity = { id: string; title: string; status: string; at: string; href: string };

export function activityKey(item: Pick<DeanActivity, "id" | "at">) {
  return `${item.id}:${item.at}`;
}

export function activityVersion(items: DeanActivity[]) {
  return items.map((item) => `${activityKey(item)}:${item.status}`).join("|");
}
