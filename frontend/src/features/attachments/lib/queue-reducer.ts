import type { QueueAction, UploadItem, UploadState } from "./upload-types";

function setState(
  items: UploadItem[],
  key: number,
  state: UploadState,
): UploadItem[] {
  return items.map((item) => (item.key === key ? { ...item, state } : item));
}

export function queueReducer(
  items: UploadItem[],
  action: QueueAction,
): UploadItem[] {
  switch (action.type) {
    case "add":
      return [...items, ...action.items];
    case "start":
      return setState(items, action.key, { status: "uploading" });
    case "done":
      return setState(items, action.key, {
        status: "done",
        attachment: action.attachment,
      });
    case "fail":
      return setState(items, action.key, {
        status: "failed",
        message: action.message,
        retryAfter: action.retryAfter,
      });
    case "retry": {
      const failed = items.find((item) => item.key === action.key);
      if (failed?.state.status !== "failed") return items;
      const rest = items.filter((item) => item.key !== action.key);
      return [...rest, { ...failed, state: { status: "queued" } }];
    }
    case "remove":
      return items.filter((item) => item.key !== action.key);
    default: {
      const unreachable: never = action;
      return unreachable;
    }
  }
}
