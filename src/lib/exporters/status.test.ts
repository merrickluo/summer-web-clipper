import { exportStatus } from "./status";

describe("exportStatus", () => {
  test("idle before a mutation runs", () => {
    expect(
      exportStatus({ isPending: false, isSuccess: false, error: null }),
    ).toEqual({ state: "idle" });
  });

  test("pending while the export runs", () => {
    expect(
      exportStatus({ isPending: true, isSuccess: false, error: null }),
    ).toEqual({ state: "pending" });
  });

  test("success after the export completes", () => {
    expect(
      exportStatus({ isPending: false, isSuccess: true, error: null }),
    ).toEqual({ state: "success" });
  });

  test("error carries the exporter failure message", () => {
    expect(
      exportStatus({
        isPending: false,
        isSuccess: false,
        error: new Error("no matching exporter found"),
      }),
    ).toEqual({ state: "error", message: "no matching exporter found" });
  });
});
