import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useVoice } from "./useVoice";

afterEach(() => vi.unstubAllGlobals());

it("waits for the final recognition event and delivers a single transcript on end", () => {
  let engine: Recognition;
  class Recognition {
    onstart = () => {};
    onend = () => {};
    onresult = (_event: unknown) => {};
    start() { engine = this; this.onstart(); }
    stop() {}
    abort() {}
  }
  vi.stubGlobal("SpeechRecognition", Recognition);
  vi.stubGlobal("isSecureContext", true);
  const onTranscript = vi.fn();
  const { result } = renderHook(() => useVoice({ onTranscript }));
  act(() => result.current.startListening());
  act(() => engine.onresult({ results: [{ 0: { transcript: "buy" } }] }));
  act(() => result.current.stopListening());
  expect(onTranscript).not.toHaveBeenCalled();
  act(() => engine.onresult({ results: [{ 0: { transcript: "buy milk" } }] }));
  act(() => { engine.onend(); engine.onend(); });
  expect(onTranscript.mock.calls).toEqual([["buy milk"]]);
  expect(result.current.isListening).toBe(false);
});
