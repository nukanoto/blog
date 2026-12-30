/**
 * 外部媒体の設定。ユーザー ID を書くと次のビルドから一覧に混ざる。
 * 空欄の媒体は取得しない。
 */
export const EXTERNAL_ACCOUNTS = {
  /** https://zenn.dev/<ここ> */
  zenn: "",
  /** https://speakerdeck.com/<ここ> */
  speakerdeck: "",
};

/** そのほかの RSS 2.0 / Atom フィード。例: { label: "Qiita", url: "https://qiita.com/<id>/feed" } */
export const EXTRA_FEEDS: { label: string; url: string }[] = [];
