// 「表示しない」の一覧の持ち方（画面の部品で共有する）。ほかを読み込まないので、node --test で確かめられる。
// 読めないときは何も隠さない（安全のための機能なので、画面を空にしない）。
export function createHiddenStore(load: () => Promise<string[]>) {
  let keys = new Set<string>();
  let started = false;
  let round = 0; // ログインし直したら、前の読み込みの結果は捨てる
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((f) => f());

  function start() {
    if (started) return;
    started = true;
    const mine = round;
    load().then(
      (list) => {
        if (mine !== round) return;
        keys = new Set([...list, ...keys]);
        emit();
      },
      () => {}
    );
  }

  return {
    has: (key: string) => keys.has(key),
    subscribe(listener: () => void) {
      listeners.add(listener);
      start();
      return () => {
        listeners.delete(listener);
      };
    },
    add(key: string) {
      keys = new Set(keys).add(key);
      emit();
    },
    reset() {
      round++;
      keys = new Set();
      started = false;
      if (listeners.size > 0) start();
      emit();
    },
  };
}
