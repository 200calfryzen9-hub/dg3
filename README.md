
# CowDG Master - プロ仕様の牛DG管理

このアプリをGitHubで正常に動作させ、スマホのChromeで使うための手順です。

## 🚀 GitHubにアップロードする前の準備

1. GitHubにリポジトリを新規作成します。
2. 作成したリポジトリの **Settings > Secrets and variables > Actions** を開きます。
3. `New repository secret` を押し、名前に `API_KEY`、値にあなたのGemini APIキーを入れて保存します。

## 📦 公開の手順

1. 全ファイルをリポジトリにPushします。
2. **Settings > Pages** を開き、`Build and deployment` > `Source` を **GitHub Actions** に変更します。
3. 数分待つと自動的にビルドが完了し、URLが発行されます。

## 📱 スマホ(Chrome)での使い方

1. 発行されたURLをスマホのChromeで開きます。
2. 右上のメニューから **「ホーム画面に追加」** または **「アプリをインストール」** を選びます。
3. ホーム画面のアイコンから起動すれば、ブラウザの枠なしで本物のアプリのように使えます。
