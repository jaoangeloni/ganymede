const TYPE = "application/x-ganymede";

export const isReferenceDrag = (data: DataTransfer) => data.types.includes(TYPE);

export function startDrag(event: React.DragEvent, ids: string[]) {
  event.dataTransfer.setData(TYPE, JSON.stringify(ids));
  event.dataTransfer.effectAllowed = "copy";
}

export function draggedIds(data: DataTransfer): string[] {
  try {
    const value: unknown = JSON.parse(data.getData(TYPE));
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}
