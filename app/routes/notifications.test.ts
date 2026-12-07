import { RouterContextProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { authSessionContext, type AuthSession } from "../auth/request-context";
import { forumReaderContext, forumWriterContext } from "../forum/request-context";
import { ForumEntityNotFoundError } from "../../db/forum-repository";
import { AccountInactiveError, AccountMissingError } from "../../db/account-state";
import { ForumStorageUnavailableError } from "../../db/hyperdrive-forum";
import { action, loader } from "./notifications";

const session = {
  user: { id: "user-1", name: "Ada", email: "ada@example.test", emailVerified: true, createdAt: new Date(), updatedAt: new Date() },
  session: { id: "session-1", token: "token", userId: "user-1", expiresAt: new Date(), createdAt: new Date(), updatedAt: new Date() },
} satisfies AuthSession;

function context(authenticated = true) {
  const value = new RouterContextProvider();
  value.set(authSessionContext, authenticated ? session : null);
  return value;
}

function openRequest({
  origin = "https://forum.example",
  notificationId = "notification-1",
}: {
  origin?: string | null;
  notificationId?: string | null;
} = {}) {
  const body = new URLSearchParams({ intent: "open" });
  if (notificationId !== null) body.set("notificationId", notificationId);
  return new Request("https://forum.example/en/notifications", {
    method: "POST",
    headers: {
      ...(origin ? { Origin: origin } : {}),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
}

function responseStatus(value: unknown) {
  return (value as { init: { status: number } }).init.status;
}

describe("notifications route", () => {
  it("requires an authenticated session", async () => {
    await expect(loader({ params: { locale: "en" }, context: context(false) }))
      .rejects.toMatchObject({ status: 401 });
  });

  it("rejects duplicate, unknown and invalid inbox pages but accepts a normalized Framework URL",async()=>{
    const value=context();
    const readNotifications=vi.fn(async(_userId:string,page:number)=>({page,total:0,hasMore:false,items:[]}));
    value.set(forumReaderContext,{readNotifications} as never);
    for(const search of ["?page=1&page=2","?unused=1","?page=-1","?page=10001","?page=01","?page=abc"]){
      await expect(loader({params:{locale:"en"},context:value,url:new URL("https://forum.example/en/notifications"+search)}))
        .rejects.toMatchObject({status:400});
    }
    expect(readNotifications).not.toHaveBeenCalled();
    // Raw Framework data URL may contain _routes; the passed url is normalized application URL.
    const result=await loader({params:{locale:"en"},context:value,
      url:new URL("https://forum.example/en/notifications?page=12")});
    expect(result.page).toBe(12);
    expect(readNotifications).toHaveBeenCalledExactlyOnceWith("user-1",12);
  });

  it("loads the current user's unified notifications with serialized timestamps", async () => {
    const value = context();
    const readNotifications = vi.fn(async () => ({page:0,total:1,hasMore:false,items:[{
      id: "notification-1",
      kind:"reply" as const,
      actorName: "Grace",
      topicId: "topic-1",
      topicTitle: "Typed APIs",
      postId: "post-2",
      createdAt: new Date("2026-10-03T10:00:00Z"),
      readAt: null,
    }]}));
    value.set(forumReaderContext, { readNotifications } as never);

    const result = await loader({ params: { locale: "ru" }, context: value });

    expect(readNotifications).toHaveBeenCalledWith("user-1",0);
    expect(result).toEqual({
      locale: "ru",page:0,total:1,hasMore:false,
      notifications: [{
        id: "notification-1",kind:"reply",
        actorName: "Grace",
        topicId: "topic-1",
        topicTitle: "Typed APIs",
        postId: "post-2",
        createdAt: "2026-10-03T10:00:00.000Z",
        readAt: null,
      }],
    });
  });

  it("allowlists notifications and masks a malformed deleted actor before .data serialization",async()=>{
    const value=context();
    const secret="SECRET_RETAINED_NOTIFICATION_ACTOR";
    const readNotifications=vi.fn(async()=>({
      page:0,total:3,hasMore:false,items:[
        {id:"n-deleted",kind:"mention" as const,actorName:secret,actorIdentityKind:"deleted" as const,
          topicId:"topic-a",topicTitle:"Safe title",postId:"post-a",caseId:null,appealId:null,
          createdAt:new Date("2026-10-03T10:00:00Z"),readAt:null,
          deactivatedAt:"SECRET_LIFECYCLE",deactivatedByUserId:"SECRET_ACTOR",
          image:"SECRET_IMAGE",email:"SECRET_EMAIL",unexpected:"SECRET_EXTRA"},
        {id:"n-active",kind:"reply" as const,actorName:"Visible actor",
          topicId:"topic-b",topicTitle:"Active title",postId:"post-b",caseId:null,
          createdAt:new Date("2026-10-03T11:00:00Z"),readAt:new Date("2026-10-04T10:00:00Z")},
        {id:"n-system",kind:"complaint-decision" as const,actorName:secret,
          topicId:null,topicTitle:null,postId:null,caseId:"case-c",appealId:null,
          createdAt:new Date("2026-10-03T12:00:00Z"),readAt:null,
          deactivatedAt:"SECRET_LIFECYCLE"},
      ],
    }));
    value.set(forumReaderContext,{readNotifications} as never);
    const result=await loader({params:{locale:"he"},context:value});
    expect(result).toEqual({locale:"he",page:0,total:3,hasMore:false,notifications:[
      {id:"n-deleted",kind:"mention",actorName:"Deleted user",actorIdentityKind:"deleted",
        topicId:"topic-a",topicTitle:"Safe title",postId:"post-a",caseId:null,appealId:null,
        createdAt:"2026-10-03T10:00:00.000Z",readAt:null},
      {id:"n-active",kind:"reply",actorName:"Visible actor",
        topicId:"topic-b",topicTitle:"Active title",postId:"post-b",caseId:null,
        createdAt:"2026-10-03T11:00:00.000Z",readAt:"2026-10-04T10:00:00.000Z"},
      {id:"n-system",kind:"complaint-decision",actorName:null,
        topicId:null,topicTitle:null,postId:null,caseId:"case-c",appealId:null,
        createdAt:"2026-10-03T12:00:00.000Z",readAt:null},
    ]});
    const serialized=JSON.stringify(result);
    for(const marker of [secret,"SECRET_LIFECYCLE","SECRET_ACTOR","SECRET_IMAGE","SECRET_EMAIL","SECRET_EXTRA"]){
      expect(serialized).not.toContain(marker);
    }
    expect(readNotifications).toHaveBeenCalledExactlyOnceWith("user-1",0);
  });

  it("serializes unavailable reply/mention without hidden source metadata or actor", async () => {
    const value = context();
    const secret = "HIDDEN_NOTIFICATION_SENTINEL";
    const readNotifications = vi.fn(async () => ({
      page: 0, total: 2, hasMore: false, items: [{
        id: "hidden-reply", kind: "reply" as const, unavailable: true as const,
        actorName: secret, actorIdentityKind: "deleted" as const,
        topicId: "hidden-topic", topicTitle: secret, postId: "hidden-post",
        caseId: secret, appealId: secret, createdAt: new Date("2026-11-01T10:00:00.000Z"), readAt: null,
      }, {
        id: "hidden-mention", kind: "mention" as const, unavailable: true as const,
        actorName: secret, topicId: "hidden-topic", topicTitle: secret, postId: "hidden-post",
        createdAt: new Date("2026-11-01T11:00:00.000Z"),
        readAt: new Date("2026-11-02T12:00:00.000Z"),
      }],
    }));
    value.set(forumReaderContext, { readNotifications } as never);
    const result = await loader({ params: { locale: "ru" }, context: value });
    expect(result).toEqual({
      locale: "ru", page: 0, total: 2, hasMore: false,
      notifications: [{
        id: "hidden-reply", kind: "reply", unavailable: true,
        actorName: null, topicId: null, topicTitle: null, postId: null,
        caseId: null, appealId: null,
        createdAt: "2026-11-01T10:00:00.000Z", readAt: null,
      }, {
        id: "hidden-mention", kind: "mention", unavailable: true,
        actorName: null, topicId: null, topicTitle: null, postId: null,
        createdAt: "2026-11-01T11:00:00.000Z", readAt: "2026-11-02T12:00:00.000Z",
      }],
    });
    expect(JSON.stringify(result)).not.toContain(secret);
    expect(JSON.stringify(result)).not.toContain("hidden-topic");
    expect(JSON.stringify(result)).not.toContain("hidden-post");
    expect(readNotifications).toHaveBeenCalledExactlyOnceWith("user-1", 0);
  });

  it("rejects duplicate, unknown, oversized and invalid notification POST before mutation",async()=>{
    const contextValue=context();
    const markNotificationRead=vi.fn();
    contextValue.set(forumWriterContext,{markNotificationRead} as never);
    const request=(body:BodyInit,contentType="application/x-www-form-urlencoded")=>new Request(
      "https://forum.example/en/notifications",{method:"POST",
      headers:{Origin:"https://forum.example","Content-Type":contentType},body});
    const invalid=[
      request("intent=open&notificationId=notification-1&notificationId=other"),
      request("intent=open&intent=open&notificationId=notification-1"),
      request("intent=open&notificationId=notification-1&extra=value"),
      request("intent=open&notificationId=notification-1&padding="+"x".repeat(65536)),
      request("intent=open&notificationId="+"x".repeat(129)),
      request("intent=open&notificationId=%20%20"),
      request("intent=edit&notificationId=notification-1"),
      request("intent=open"),
      request("intent=open&notificationId=notification-1","text/plain"),
      request(new Uint8Array([255])),
    ];
    for(const item of invalid){
      const result=await action({request:item,params:{locale:"en"},context:contextValue});
      expect(responseStatus(result)).toBe(400);
    }
    expect(markNotificationRead).not.toHaveBeenCalled();
  });

  it("rejects a guest action before reading notification storage", async () => {
    const value = context(false);
    const markNotificationRead = vi.fn();
    value.set(forumWriterContext, { markNotificationRead } as never);

    const result = await action({
      request: openRequest(),
      params: { locale: "en" },
      context: value,
    });

    expect(responseStatus(result)).toBe(401);
    expect(markNotificationRead).not.toHaveBeenCalled();
  });

  it("rejects a cross-origin action before reading notification storage", async () => {
    const value = context();
    const markNotificationRead = vi.fn();
    value.set(forumWriterContext, { markNotificationRead } as never);

    const result = await action({
      request: openRequest({ origin: "https://evil.example" }),
      params: { locale: "en" },
      context: value,
    });

    expect(responseStatus(result)).toBe(403);
    expect(markNotificationRead).not.toHaveBeenCalled();
  });

  it("rejects a missing notification ID before reading notification storage", async () => {
    const value = context();
    const markNotificationRead = vi.fn();
    value.set(forumWriterContext, { markNotificationRead } as never);

    const result = await action({
      request: openRequest({ notificationId: null }),
      params: { locale: "en" },
      context: value,
    });

    expect(responseStatus(result)).toBe(400);
    expect(markNotificationRead).not.toHaveBeenCalled();
  });

  it("returns not found for an invalid notification ID", async () => {
    const value = context();
    const markNotificationRead = vi.fn(async () => {
      throw new ForumEntityNotFoundError("notification does not exist");
    });
    value.set(forumWriterContext, { markNotificationRead } as never);

    const result = await action({
      request: openRequest({ notificationId: "missing-notification" }),
      params: { locale: "en" },
      context: value,
    });

    expect(responseStatus(result)).toBe(404);
    expect(markNotificationRead).toHaveBeenCalledExactlyOnceWith({
      userId: "user-1",
      notificationId: "missing-notification",
    });
  });

  it("maps late inactive/missing lifecycle denial to generic private 401 with no redirect", async () => {
    const value = context();
    const markNotificationRead = vi.fn();
    value.set(forumWriterContext, { markNotificationRead } as never);
    for (const error of [new AccountInactiveError(), new AccountMissingError()]) {
      markNotificationRead.mockRejectedValueOnce(error);
      const result = await action({
        request: openRequest(), params: { locale: "en" }, context: value,
      });
      expect(result).not.toBeInstanceOf(Response);
      expect(result).toMatchObject({
        data: { error: "unauthenticated" },
        init: { status: 401, headers: { "Cache-Control": "private, no-store" } },
      });
      expect(JSON.stringify(result)).not.toMatch(/AccountInactive|AccountMissing|deactivated|Location/);
    }
    expect(markNotificationRead).toHaveBeenCalledTimes(2);
    expect(markNotificationRead).toHaveBeenLastCalledWith({
      userId: "user-1", notificationId: "notification-1",
    });
    markNotificationRead.mockRejectedValueOnce(new ForumStorageUnavailableError());
    const unavailable = await action({
      request: openRequest(), params: { locale: "en" }, context: value,
    });
    expect(unavailable).toMatchObject({
      data: { error: "unavailable" },
      init: { status: 503, headers: { "Cache-Control": "private, no-store" } },
    });
    const bug = new Error("unexpected notification failure");
    markNotificationRead.mockRejectedValueOnce(bug);
    await expect(action({
      request: openRequest(), params: { locale: "en" }, context: value,
    })).rejects.toBe(bug);
  });

  it("opens a hidden reply/mention through a neutral inbox redirect after marking read", async () => {
    for (const locale of ["en", "ru", "he"]) {
      const value = context();
      const markNotificationRead = vi.fn(async () => ({ kind: "unavailable" as const }));
      value.set(forumWriterContext, { markNotificationRead } as never);
      const response = await action({
        request: openRequest({ notificationId: "hidden-reply" }),
        params: { locale }, context: value,
      });
      expect(response).toBeInstanceOf(Response);
      expect((response as Response).status).toBe(302);
      expect((response as Response).headers.get("Location")).toBe(`/${locale}/notifications`);
      expect((response as Response).headers.get("Cache-Control")).toBe("private, no-store");
      expect(JSON.stringify([...((response as Response).headers.entries())]))
        .not.toMatch(/hidden-topic|hidden-post|secret-title/iu);
      expect(markNotificationRead).toHaveBeenCalledExactlyOnceWith({
        userId: "user-1", notificationId: "hidden-reply",
      });
    }
  });

  it("marks the selected notification read and redirects to its reply", async () => {
    const value = context();
    const markNotificationRead = vi.fn(async () => ({ kind:"reply" as const,topicId: "topic-1", postId: "post-2" }));
    value.set(forumWriterContext, { markNotificationRead } as never);

    const request = new Request("https://forum.example/ru/notifications", {
      method: "POST",
      headers: {
        Origin: "https://forum.example",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        intent: "open",
        notificationId: "notification-1",
      }),
    });

    const response = await action({ request, params: { locale: "ru" }, context: value });

    expect(markNotificationRead).toHaveBeenCalledWith({
      userId: "user-1",
      notificationId: "notification-1",
    });
    expect(response).toBeInstanceOf(Response);
    expect((response as Response).status).toBe(302);
    expect((response as Response).headers.get("Location")).toBe("/ru/topics/topic-1?post=post-2#post-post-2");
  });it("opens a complaint result through the same private notification action",async()=>{
    const value=context();
    const markNotificationRead=vi.fn(async()=>({kind:"complaint-decision" as const,caseId:"case-7"}));
    value.set(forumWriterContext,{markNotificationRead} as never);
    const response=await action({request:openRequest(),params:{locale:"en"},context:value});
    expect((response as Response).headers.get("Location")).toBe("/en/complaints/case-7/result");
    expect(markNotificationRead).toHaveBeenCalledWith({userId:"user-1",notificationId:"notification-1"});
  });
  it("opens own Appeal result at its immutable anchor",async()=>{
    const value=context();
    const markNotificationRead=vi.fn(async()=>({kind:"complaint-appeal-result" as const,caseId:"case-7",appealId:"appeal-2"}));
    value.set(forumWriterContext,{markNotificationRead} as never);
    const response=await action({request:openRequest(),params:{locale:"he"},context:value});
    expect((response as Response).headers.get("Location")).toBe("/he/complaints/case-7/result#appeal-appeal-2");
    expect((response as Response).headers.get("Cache-Control")).toBe("private, no-store");
    expect(markNotificationRead).toHaveBeenCalledExactlyOnceWith({userId:"user-1",notificationId:"notification-1"});
  });
});
