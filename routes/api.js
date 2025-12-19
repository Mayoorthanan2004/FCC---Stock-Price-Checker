"use strict";
const axios = require("axios");

let stockLikes = {}; // stores likes per stock { 'GOOG': { likes: 2, ips: [] } }

module.exports = function (app) {
  app.route("/api/stock-prices").get(async function (req, res) {
    try {
      let { stock, like } = req.query;
      const userIP = req.ip;

      if (!stock) return res.json({ error: "Stock symbol required" });

      // handle multiple stocks
      let stocks = Array.isArray(stock) ? stock : stock.split(",");
      let stockData = [];

      for (let s of stocks) {
        s = s.toUpperCase();

        // initialize storage
        if (!stockLikes[s]) stockLikes[s] = { likes: 0, ips: [] };

        // handle like
        if (like === "true" && !stockLikes[s].ips.includes(userIP)) {
          stockLikes[s].likes++;
          stockLikes[s].ips.push(userIP);
        }

        // fetch stock price
        const response = await axios.get(
          `https://stock-price-checker-proxy.freecodecamp.rocks/v1/stock/${s}/quote`,
        );
        const price = parseFloat(response.data.latestPrice);

        stockData.push({ stock: s, price: price, likes: stockLikes[s].likes });
      }

      // handle two stocks relative likes
      if (stockData.length === 2) {
        const rel1 = stockData[0].likes - stockData[1].likes;
        const rel2 = stockData[1].likes - stockData[0].likes;
        stockData = [
          {
            stock: stockData[0].stock,
            price: stockData[0].price,
            rel_likes: rel1,
          },
          {
            stock: stockData[1].stock,
            price: stockData[1].price,
            rel_likes: rel2,
          },
        ];
      } else {
        stockData = stockData[0]; // single stock
      }

      res.json({ stockData });
    } catch (err) {
      console.error(err);
      res.json({ error: "Error fetching stock data" });
    }
  });
};
