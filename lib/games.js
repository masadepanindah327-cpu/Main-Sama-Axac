export const games = [
  { id: "catur", name: "Catur", line: "Sekali skakmat, selesai.", players: "2 pemain", kind: "chess", target: 1, max: 2,
    rules: "Skakmat raja lawan. Sekali menang langsung juara." },
  { id: "sumo", name: "Sumo", line: "Dorong sampai keluar ring.", players: "2 sampai 4 pemain", kind: "sumo", target: 3, max: 4,
    rules: "Panahmu berputar. Tahan tombol untuk maju ke arah panah. Yang terakhir di ring dapat 1 poin." },
  { id: "balap", name: "Balapan", line: "Duluan tiga poin, juara.", players: "2 sampai 4 pemain", kind: "race", target: 3, max: 4,
    rules: "Tahan untuk gas, lepas untuk rem. Terlalu kencang di tikungan bikin terpelintir. Dua putaran per ronde." },
  { id: "tictactoe", name: "Tic tac toe", line: "Tiga sejajar, dapat poin.", players: "2 pemain", kind: "board", target: 3, max: 2,
    rules: "Buat tiga tanda sejajar. Duluan 3 poin menang." },
  { id: "empat", name: "Empat sejajar", line: "Jatuhkan koin, sambung empat.", players: "2 pemain", kind: "board", target: 3, max: 2,
    rules: "Ketuk kolom untuk menjatuhkan koin. Sambung empat. Duluan 3 poin menang." },
  { id: "othello", name: "Othello", line: "Jepit dan balik warnanya.", players: "2 pemain", kind: "board", target: 1, max: 2,
    rules: "Jepit koin lawan untuk membaliknya. Koin terbanyak di akhir menang." },
];
