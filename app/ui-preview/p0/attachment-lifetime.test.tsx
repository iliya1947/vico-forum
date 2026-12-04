// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { AttachmentUrlProvider, draftAttachmentReference, useAttachmentUrl, type AttachmentReference } from "../../forum/attachment-url";
import { createPreviewAttachmentUrls } from "./attachment-urls";

afterEach(cleanup);

function View({ reference, label }: { reference: AttachmentReference; label: string }) {
  const url = useAttachmentUrl(reference, "inline");
  return url ? <a href={url}>{label}</a> : <span>{label} unavailable</span>;
}

it("shares committed draft leases, revokes after the final consumer, and reclaims repeated operations", () => {
  const reference = draftAttachmentReference("op", "topic:a:reply", "asset");
  let admitted = true;
  let sequence = 0;
  const createObjectURL = vi.fn(() => "blob:https://preview.test/" + ++sequence);
  const revokeObjectURL = vi.fn();
  const registry = createPreviewAttachmentUrls(ref => admitted ? {
    reference: ref, fileName: "image.png", detectedType: "png", bytes: new Uint8Array([1, 2, 3]),
  } : null, { createObjectURL, revokeObjectURL });
  const tree = (first: boolean, second: boolean) =>
    <AttachmentUrlProvider resolve={registry.resolveIfAvailable} drafts={registry.drafts}>
      {first && <View reference={reference} label="editor" />}
      {second && <View reference={reference} label="markdown" />}
    </AttachmentUrlProvider>;
  const view = render(tree(true, true));
  try {
    const first = screen.getByRole("link", { name: "editor" }).getAttribute("href");
    expect(screen.getByRole("link", { name: "markdown" }).getAttribute("href")).toBe(first);
    expect(createObjectURL).toHaveBeenCalledOnce();
    view.rerender(tree(false, true));
    expect(revokeObjectURL).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "markdown" }).getAttribute("href")).toBe(first);
    view.rerender(tree(false, false));
    expect(revokeObjectURL).toHaveBeenCalledWith(first);
    view.rerender(tree(true, true));
    const next = screen.getByRole("link", { name: "editor" }).getAttribute("href");
    expect(next).not.toBe(first);
    admitted = false;
    view.rerender(tree(true, true));
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(revokeObjectURL.mock.calls.map(call => call[0])).toEqual([first, next]);
    admitted = true;
    view.rerender(tree(true, false));
    const final = screen.getByRole("link", { name: "editor" }).getAttribute("href");
    view.unmount();
    expect(revokeObjectURL.mock.calls.map(call => call[0])).toEqual([first, next, final]);
    expect(createObjectURL).toHaveBeenCalledTimes(3);
  } finally { view.unmount(); registry.dispose(); }
  expect(revokeObjectURL).toHaveBeenCalledTimes(3);
});
