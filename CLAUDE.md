# きんじょの本棚 - 近くの本棚を探すWebアプリ

## プロジェクト概要
「きんじょの本棚」の位置情報を活用し、現在地から近い本棚を探せるスマホ向けWebアプリ。

## 技術スタック
- 静的HTML/CSS/JS（ビルドツール不要）
- Leaflet + OpenStreetMap（地図表示、APIキー不要）
- Geolocation API（現在地取得）

## ファイル構成
- `index.html` - エントリポイント
- `css/style.css` - レスポンシブスタイル（モバイルファースト）
- `js/app.js` - メインアプリロジック（地図、位置情報、リスト、詳細画面）
- `js/data.js` - 本棚データ292件（KMLから自動生成、手動編集不可）
- `js/distance.js` - Haversine距離計算

## データソース
- Google My Maps KML: https://www.google.com/maps/d/kml?mid=19unhIrIkkFOl1YLWUDUdKHBqrgZ8c25f&forcekml=1
- `js/data.js`はKMLをPythonでパースして生成。更新時は再生成する。
- KML座標は`経度,緯度,高度`の順（Leafletは`[緯度, 経度]`なので注意）

## 主な機能
- 現在地から2km圏内の本棚を近い順に表示
- 本棚タップで詳細画面（本の一覧、Google Mapsルート検索）
- 2km圏内に本棚がない場合は最寄り5件をフォールバック表示

## 開発
- ローカル確認: `python3 -m http.server 8080`
- 位置情報はHTTPSまたはlocalhostでのみ動作
