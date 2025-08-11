import path from "path";
import webpack from "webpack";
import HtmlWebpackPlugin from "html-webpack-plugin";
import CopyWebpackPlugin from "copy-webpack-plugin";
import dotenv from "dotenv";

dotenv.config(); // loads .env into process.env (for local build)

const __dirname = path.resolve();

export default {
  entry: "./src/index.ts",
  output: {
    filename: "bundle.[contenthash].js",
    path: path.resolve(__dirname, "dist"),
    clean: true
  },
  resolve: {
    extensions: [".ts", ".js"]
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        use: "ts-loader",
        exclude: /node_modules/
      },
      {
        test: /\.css$/i,
        use: ["style-loader", "css-loader"]
      }
    ]
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: path.resolve(__dirname, "web/index.html"),
      inject: "body"
    }),
    // ✅ styles.css を web/css/ 配下に移動したため、そのディレクトリだけを dist/css へコピー
    new CopyWebpackPlugin({
      patterns: [
        { from: path.resolve(__dirname, "web/css"), to: path.resolve(__dirname, "dist/css") }
      ]
    }),
    new webpack.DefinePlugin({
      "process.env": JSON.stringify({
        OPENAI_API_KEY: process.env.OPENAI_API_KEY || "",
        OPENAI_BASE_URL: process.env.OPENAI_BASE_URL || "https://api.openai.com/v1"
      })
    })
  ],
  devServer: {
    static: {
      directory: path.resolve(__dirname, "dist")
    },
    open: false,
    port: 8088,
    hot: true,
    client: {
      overlay: true
    },
    watchFiles: ["web/**/*", "src/**/*", "web/css/**/*"]
  },
  performance: {
    hints: false
  }
};
