import test from "node:test";
import assert from "node:assert/strict";
import { validName, validCode, cleanCode, pickGame } from "../lib/online.js";

test("nama: huruf, angka, spasi, titik, garis; maksimal 14", () => {
  for (const ok of ["Axac", "Budi 2", "Ani_x", "Sari.W", "Ö Çağrı"]) assert.ok(validName(ok), ok);
  for (const bad of ["", "   ", "<b>x</b>", "a".repeat(15), "x;drop", "a\u202eb"]) assert.ok(!validName(bad), bad);
});

test("kode room: 5 karakter tanpa huruf mirip", () => {
  assert.ok(validCode("abcde".replace("e", "f")));
  assert.equal(cleanCode(" k7m2p "), "K7M2P");
  for (const bad of ["K7M2", "K7M2PX", "IO01L", "k7m2!"]) assert.ok(!validCode(bad), bad);
});

test("voting: terbanyak menang, seri diundi, kosong tetap valid", () => {
  const players = [{ vote: "sumo" }, { vote: "catur" }, { vote: "catur" }];
  assert.equal(pickGame(players, ["sumo", "catur"]), "catur");
  const tie = [{ vote: "sumo" }, { vote: "catur" }];
  assert.equal(pickGame(tie, ["sumo", "catur"], () => 0), "sumo");
  assert.equal(pickGame(tie, ["sumo", "catur"], () => 0.99), "catur");
  assert.ok(["sumo", "catur"].includes(pickGame([{ vote: null }], ["sumo", "catur"])));
  assert.equal(pickGame([{ vote: "hantu" }, { vote: "sumo" }], ["sumo", "catur"]), "sumo");
});
