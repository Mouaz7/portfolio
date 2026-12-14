/**
 * @jest-environment node
 */

jest.mock("server-only", () => ({}));

import { readLimitedJson, RequestBodyError } from "@/lib/security/read-limited-json.server";

function jsonRequest(body: BodyInit | null, headers: Record<string, string> = {}) {
  return new Request("https://portfolio.test/api/example", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body,
  });
}

function streamRequest(chunks: Uint8Array[], headers: Record<string, string> = {}) {
  let pulled = 0;
  const cancel = jest.fn();
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (pulled < chunks.length) controller.enqueue(chunks[pulled++]);
      else controller.close();
    },
    cancel,
  });
  const request = new Request("https://portfolio.test/api/example", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: stream,
    duplex: "half",
  } as RequestInit & { duplex: "half" });
  return { request, cancel, pulled: () => pulled };
}

async function expectBodyError(promise: Promise<unknown>, status: number, code: string) {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(RequestBodyError);
  expect(error).toMatchObject({ status, code, message: code });
}

describe("readLimitedJson", () => {
  const env = process.env as Record<string, string | undefined>;
  const originalNodeEnv = env.NODE_ENV;

  afterEach(() => {
    env.NODE_ENV = originalNodeEnv;
  });

  it("parses a JSON object, whatever the case and parameters of the media type", async () => {
    await expect(readLimitedJson(jsonRequest('{"tags":["projects"]}'), 1024))
      .resolves.toEqual({ tags: ["projects"] });
    await expect(readLimitedJson(
      jsonRequest('{"a":1}', { "Content-Type": "Application/JSON; charset=utf-8" }),
      1024,
    )).resolves.toEqual({ a: 1 });
  });

  it.each([
    ["no content type", undefined],
    ["HTML", "text/html"],
    ["a form", "application/x-www-form-urlencoded"],
    ["a JSON look-alike", "application/json-patch+json"],
  ])("rejects %s with 415 before reading the body", async (_label, contentType) => {
    const headers = new Headers();
    if (contentType) headers.set("Content-Type", contentType);
    const request = new Request("https://portfolio.test/api/example", {
      method: "POST",
      headers,
      body: new Blob(['{"a":1}']),
    });

    await expectBodyError(readLimitedJson(request, 1024), 415, "unsupported_media_type");
    expect(request.bodyUsed).toBe(false);
  });

  it("accepts text/plain only in the test environment", async () => {
    const plain = () => jsonRequest('{"a":1}', { "Content-Type": "text/plain;charset=UTF-8" });
    await expect(readLimitedJson(plain(), 1024)).resolves.toEqual({ a: 1 });

    env.NODE_ENV = "production";
    await expectBodyError(readLimitedJson(plain(), 1024), 415, "unsupported_media_type");
  });

  it("rejects an announced Content-Length above the limit without reading the body", async () => {
    const request = jsonRequest("{}", { "Content-Length": "1025" });

    await expectBodyError(readLimitedJson(request, 1024), 413, "body_too_large");
    expect(request.bodyUsed).toBe(false);
  });

  it("accepts a body of exactly the limit", async () => {
    const body = JSON.stringify({ value: "x".repeat(20) });
    await expect(readLimitedJson(jsonRequest(body), Buffer.byteLength(body)))
      .resolves.toEqual({ value: "x".repeat(20) });
  });

  it("stops reading a stream that grows past the limit, whatever Content-Length said", async () => {
    const chunk = new TextEncoder().encode(`{"value":"${"x".repeat(40)}`);
    const { request, cancel, pulled } = streamRequest([chunk, chunk, chunk, chunk]);

    await expectBodyError(readLimitedJson(request, 64), 413, "body_too_large");
    expect(cancel).toHaveBeenCalled();
    expect(pulled()).toBeLessThan(4);
  });

  it("decodes multi-byte characters split across chunks", async () => {
    const bytes = new TextEncoder().encode('{"name":"مرحبا åäö"}');
    const { request } = streamRequest([bytes.subarray(0, 10), bytes.subarray(10, 11), bytes.subarray(11)]);

    await expect(readLimitedJson(request, 1024)).resolves.toEqual({ name: "مرحبا åäö" });
  });

  it("treats a request without a body as an empty object", async () => {
    const request = new Request("https://portfolio.test/api/example", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });

    await expect(readLimitedJson(request, 1024)).resolves.toEqual({});
  });

  it.each([
    ["malformed JSON", "{"],
    ["an empty body", ""],
    ["an array", "[1,2]"],
    ["null", "null"],
    ["a string", '"text"'],
    ["a number", "42"],
  ])("rejects %s with 400", async (_label, body) => {
    await expectBodyError(readLimitedJson(jsonRequest(body), 1024), 400, "invalid_json");
  });
});
