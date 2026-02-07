## geminal

geminalは、ターミナルでGeminiと会話をすることができるコマンドラインのツールです。  
チャットの内容はローカルに保存され、継続的な会話となっておりますが、一時的な会話をすることも可能となっております。

## 使用方法

GEMINI_API_KEYという環境変数を設定しておくと便利です。

```bash
$ export GEMINI_API_KEY="your_api_key_here"
```

--sessionのオプションには、チャットの識別子を入力します。
そうすると、継続的に会話をすることができるようになります。

```bash
$ geminal --session greetings --prompt "おはようございます！"
```

--tempのオプションを用いると、一時的なチャットになります。

```bash
$ geminal --temp --prompt "こんにちは！"
```

## ライセンス

[MIT](LICENSE)
