import { describe, expect, test } from "vitest";
import {
  addToCart, cartTotal, countItems, matchCart, MAX_LINES, MAX_QUANTITY, orderMessage, parseCart, setQuantity,
} from "../../lib/cart";

const sofa = { id: 1, name: "Green velvet sofa", tag: "SOFA-001", price: 42000 };
const chair = { id: 7, name: "Wooden side chair", tag: "CHAIR-001", price: 4500 };

describe("saved cart", () => {
  test("survives being saved and read back", () => {
    const cart = [{ id: 1, quantity: 2 }, { id: 7, quantity: 1 }];
    expect(parseCart(JSON.stringify(cart))).toEqual(cart);
  });

  test.each([null, "", "{", "null", "5", '{"id":1}'])("reads %j as empty", (saved) => {
    expect(parseCart(saved)).toEqual([]);
  });

  test("drops damaged and repeated lines and caps quantities", () => {
    const saved = [
      null, { id: "1", quantity: 1 }, { id: 2, quantity: 0 }, { id: 3, quantity: 1.5 }, { id: -4, quantity: 1 },
      { id: 5, quantity: 1000, name: "ignored" }, { id: 5, quantity: 2 },
    ];
    expect(parseCart(JSON.stringify(saved))).toEqual([{ id: 5, quantity: MAX_QUANTITY }]);
  });
});

describe("changing the cart", () => {
  test("adds a product, then raises its quantity", () => {
    const once = addToCart([], 1);
    expect(once).toEqual([{ id: 1, quantity: 1 }]);
    expect(addToCart(once, 1)).toEqual([{ id: 1, quantity: 2 }]);
  });

  test("stops at the largest quantity and number of products", () => {
    const most = [{ id: 1, quantity: MAX_QUANTITY }];
    expect(addToCart(most, 1)).toBe(most);
    const full = Array.from({ length: MAX_LINES }, (_, i) => ({ id: i + 1, quantity: 1 }));
    expect(addToCart(full, 999)).toBe(full);
  });

  test("changes a quantity, and removes at zero", () => {
    const cart = [{ id: 1, quantity: 2 }, { id: 7, quantity: 1 }];
    expect(setQuantity(cart, 1, 5)).toEqual([{ id: 1, quantity: 5 }, { id: 7, quantity: 1 }]);
    expect(setQuantity(cart, 1, 0)).toEqual([{ id: 7, quantity: 1 }]);
    expect(countItems(cart)).toBe(3);
  });
});

test("uses the current price, and lists products no longer on sale", () => {
  const lines = [{ id: 1, quantity: 2 }, { id: 99, quantity: 1 }];
  const { items, unavailable } = matchCart(lines, [{ ...sofa, price: 40000 }]);
  expect(cartTotal(items)).toBe(80000);
  expect(unavailable).toEqual([99]);
});

test("the order message lists name, tag, quantity and price, then the total", () => {
  expect(orderMessage("Hi, I am interested in these products:", [{ product: sofa, quantity: 3 }, { product: chair, quantity: 1 }])).toBe(
    "Hi, I am interested in these products:\n" +
      "1. Green velvet sofa (SOFA-001), quantity: 3, price: ₹42,000 each, ₹1,26,000\n" +
      "2. Wooden side chair (CHAIR-001), quantity: 1, price: ₹4,500\n" +
      "Total: ₹1,30,500",
  );
});
