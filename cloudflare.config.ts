import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "about-naosuke884",
		compatibilityDate: "2026-03-17",
		// nodejs_alsは、@astrojs/solid-jsのレンダラーがnode:async_hooksをimportするため。
		// アダプターが自動で足すのはビルド時のprerender worker向けだけなので、デプロイするworkerには自前で指定する。
		// nodejs_compatにしないのは、Node API全体のpolyfillが入り、使わないものまでworkerに載るため
		compatibilityFlags: ["global_fetch_strictly_public", "nodejs_als"],
		entrypoint: "@astrojs/cloudflare/entrypoints/server",
		// 旧workers.devドメインは重複コンテンツ防止のため無効化する
		workersDev: false,
		observability: {
			enabled: true,
		},
		// カスタムドメイン。デプロイ時にDNSレコードと証明書が自動設定される
		domains: ["hayashi-naoki.com"],
		env: {
			ASSETS: bindings.assets(),
		},
	},
});
