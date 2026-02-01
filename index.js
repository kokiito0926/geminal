#!/usr/bin/env node

// コマンドライン引数から、一意な識別子を割り当てられるように実装した。
// >> $ ./src/example.js --session $(id -u) --prompt "足し算について教えてください。"
// >> $ ./src/example.js --session $(id -u) --prompt "先ほど、ぼくはなんと質問したのでしょうか？"
// >> 2026/01/31 19:48.

// ターミナルの識別子などは取得することができないみたい。
// そのため、コマンドライン引数から、一意な識別子を割り当てるようにしたほうがいい。
// >> $ id -u
// >> 2026/01/31 16:21.

// process.ppidの場合、Node.jsのプロセスの識別子が取得されているみたい。
// そのため、コマンドライン引数で識別子を設定するようにしたほうがいいのかもしれない。
// >> 2026/01/31 15:58.

// プログラムを起動するたびに、識別子が変わってしまう。
// process.ppidではなくて、他のメソッドでBashの識別子を取得しなければいけない。
/*
const sessionId = process.ppid;
*/
// >> 2026/01/31 15:54.

import { GoogleGenAI } from "@google/genai";
import { fs, path, minimist, stdin } from "zx";

const args = minimist(process.argv.slice(2));
const dir = args.dir || "./.geminal";
const config = args.config;
let prompt = args.prompt;
const apiKey = args.apiKey || process.env.GEMINI_API_KEY;
const model = args.model || "gemini-3-flash-preview";
const isTempMode = args.temp || false;
const isClearMode = args.clear || false;
const session = args.session || Date.now();

if (!apiKey) {
	console.error("Error: api key is not set.");
	process.exit(1);
}

if (!prompt && !process.stdin.isTTY) {
	prompt = await stdin();
}

if (!prompt) {
	console.error("Error: prompt is not set.");
	process.exit(1);
}

const sessionId = session;
// const sessionId = process.ppid;
const historyPath = path.join(dir, `${sessionId}.json`);

if (isClearMode) {
	if (fs.pathExistsSync(historyPath)) {
		fs.removeSync(historyPath);
		console.log(`History for session ${sessionId} has been cleared.`);
	} else {
		console.log(`No history found for session ${sessionId}.`);
	}
	process.exit(0);
}

await fs.ensureDir(dir);

const configJson = config ? fs.readJsonSync(config) : {};

let history = [];

if (!isTempMode && fs.pathExistsSync(historyPath)) {
	history = fs.readJsonSync(historyPath);
}

const ai = new GoogleGenAI({ apiKey: apiKey });
// const ai = new GoogleGenAI(apiKey);

try {
	if (isTempMode) {
		const result = await ai.models.generateContentStream({
			model: model,
			contents: prompt,
			config: configJson,
		});

		for await (const chunk of result) {
			process.stdout.write(chunk.text);
		}
	} else {
		const chat = ai.chats.create({
			model: model,
			config: configJson,
			history: history,
		});

		const result = await chat.sendMessageStream({
			message: prompt,
		});
		let fullResponse = "";

		for await (const chunk of result) {
			const chunkText = chunk.text;
			process.stdout.write(chunkText);
			fullResponse += chunkText;
		}

		history.push({ role: "user", parts: [{ text: prompt }] });
		history.push({ role: "model", parts: [{ text: fullResponse }] });

		fs.writeJsonSync(historyPath, history, { spaces: 2 });
	}
} catch (e) {
	console.error(`Error: ${e.message}`);
}
