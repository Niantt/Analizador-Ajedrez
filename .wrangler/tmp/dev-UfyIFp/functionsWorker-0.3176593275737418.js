var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// .wrangler/tmp/pages-c7uXh4/functionsWorker-0.3176593275737418.mjs
var __create = Object.create;
var __defProp2 = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name2 = /* @__PURE__ */ __name((target, value) => __defProp2(target, "name", { value, configurable: true }), "__name");
var __esm = /* @__PURE__ */ __name((fn, res, err) => /* @__PURE__ */ __name(function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
}, "__init"), "__esm");
var __commonJS = /* @__PURE__ */ __name((cb, mod) => /* @__PURE__ */ __name(function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
}, "__require"), "__commonJS");
var __copyProps = /* @__PURE__ */ __name((to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp2(to, key, { get: /* @__PURE__ */ __name(() => from[key], "get"), enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
}, "__copyProps");
var __toESM = /* @__PURE__ */ __name((mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp2(target, "default", { value: mod, enumerable: true }) : target,
  mod
)), "__toESM");
var require_chess_min = __commonJS({
  "../chess.min.js"(exports) {
    init_functionsRoutes_0_3267185325075914();
    var Chess2 = /* @__PURE__ */ __name2(function(fen) {
      var BLACK = "b";
      var WHITE = "w";
      var EMPTY = -1;
      var PAWN = "p";
      var KNIGHT = "n";
      var BISHOP = "b";
      var ROOK = "r";
      var QUEEN = "q";
      var KING = "k";
      var SYMBOLS = "pnbrqkPNBRQK";
      var DEFAULT_POSITION = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
      var POSSIBLE_RESULTS = ["1-0", "0-1", "1/2-1/2", "*"];
      var PAWN_OFFSETS = {
        b: [16, 32, 17, 15],
        w: [-16, -32, -17, -15]
      };
      var PIECE_OFFSETS = {
        n: [-18, -33, -31, -14, 18, 33, 31, 14],
        b: [-17, -15, 17, 15],
        r: [-16, 1, 16, -1],
        q: [-17, -16, -15, 1, 17, 16, 15, -1],
        k: [-17, -16, -15, 1, 17, 16, 15, -1]
      };
      var ATTACKS = [
        20,
        0,
        0,
        0,
        0,
        0,
        0,
        24,
        0,
        0,
        0,
        0,
        0,
        0,
        20,
        0,
        0,
        20,
        0,
        0,
        0,
        0,
        0,
        24,
        0,
        0,
        0,
        0,
        0,
        20,
        0,
        0,
        0,
        0,
        20,
        0,
        0,
        0,
        0,
        24,
        0,
        0,
        0,
        0,
        20,
        0,
        0,
        0,
        0,
        0,
        0,
        20,
        0,
        0,
        0,
        24,
        0,
        0,
        0,
        20,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        20,
        0,
        0,
        24,
        0,
        0,
        20,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        20,
        2,
        24,
        2,
        20,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        2,
        53,
        56,
        53,
        2,
        0,
        0,
        0,
        0,
        0,
        0,
        24,
        24,
        24,
        24,
        24,
        24,
        56,
        0,
        56,
        24,
        24,
        24,
        24,
        24,
        24,
        0,
        0,
        0,
        0,
        0,
        0,
        2,
        53,
        56,
        53,
        2,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        20,
        2,
        24,
        2,
        20,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        20,
        0,
        0,
        24,
        0,
        0,
        20,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        20,
        0,
        0,
        0,
        24,
        0,
        0,
        0,
        20,
        0,
        0,
        0,
        0,
        0,
        0,
        20,
        0,
        0,
        0,
        0,
        24,
        0,
        0,
        0,
        0,
        20,
        0,
        0,
        0,
        0,
        20,
        0,
        0,
        0,
        0,
        0,
        24,
        0,
        0,
        0,
        0,
        0,
        20,
        0,
        0,
        20,
        0,
        0,
        0,
        0,
        0,
        0,
        24,
        0,
        0,
        0,
        0,
        0,
        0,
        20
      ];
      var RAYS = [
        17,
        0,
        0,
        0,
        0,
        0,
        0,
        16,
        0,
        0,
        0,
        0,
        0,
        0,
        15,
        0,
        0,
        17,
        0,
        0,
        0,
        0,
        0,
        16,
        0,
        0,
        0,
        0,
        0,
        15,
        0,
        0,
        0,
        0,
        17,
        0,
        0,
        0,
        0,
        16,
        0,
        0,
        0,
        0,
        15,
        0,
        0,
        0,
        0,
        0,
        0,
        17,
        0,
        0,
        0,
        16,
        0,
        0,
        0,
        15,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        17,
        0,
        0,
        16,
        0,
        0,
        15,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        17,
        0,
        16,
        0,
        15,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        17,
        16,
        15,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        1,
        1,
        1,
        1,
        1,
        1,
        1,
        0,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        -1,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        -15,
        -16,
        -17,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        -15,
        0,
        -16,
        0,
        -17,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        -15,
        0,
        0,
        -16,
        0,
        0,
        -17,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        -15,
        0,
        0,
        0,
        -16,
        0,
        0,
        0,
        -17,
        0,
        0,
        0,
        0,
        0,
        0,
        -15,
        0,
        0,
        0,
        0,
        -16,
        0,
        0,
        0,
        0,
        -17,
        0,
        0,
        0,
        0,
        -15,
        0,
        0,
        0,
        0,
        0,
        -16,
        0,
        0,
        0,
        0,
        0,
        -17,
        0,
        0,
        -15,
        0,
        0,
        0,
        0,
        0,
        0,
        -16,
        0,
        0,
        0,
        0,
        0,
        0,
        -17
      ];
      var SHIFTS = { p: 0, n: 1, b: 2, r: 3, q: 4, k: 5 };
      var FLAGS = {
        NORMAL: "n",
        CAPTURE: "c",
        BIG_PAWN: "b",
        EP_CAPTURE: "e",
        PROMOTION: "p",
        KSIDE_CASTLE: "k",
        QSIDE_CASTLE: "q"
      };
      var BITS = {
        NORMAL: 1,
        CAPTURE: 2,
        BIG_PAWN: 4,
        EP_CAPTURE: 8,
        PROMOTION: 16,
        KSIDE_CASTLE: 32,
        QSIDE_CASTLE: 64
      };
      var RANK_1 = 7;
      var RANK_2 = 6;
      var RANK_3 = 5;
      var RANK_4 = 4;
      var RANK_5 = 3;
      var RANK_6 = 2;
      var RANK_7 = 1;
      var RANK_8 = 0;
      var SQUARES = {
        a8: 0,
        b8: 1,
        c8: 2,
        d8: 3,
        e8: 4,
        f8: 5,
        g8: 6,
        h8: 7,
        a7: 16,
        b7: 17,
        c7: 18,
        d7: 19,
        e7: 20,
        f7: 21,
        g7: 22,
        h7: 23,
        a6: 32,
        b6: 33,
        c6: 34,
        d6: 35,
        e6: 36,
        f6: 37,
        g6: 38,
        h6: 39,
        a5: 48,
        b5: 49,
        c5: 50,
        d5: 51,
        e5: 52,
        f5: 53,
        g5: 54,
        h5: 55,
        a4: 64,
        b4: 65,
        c4: 66,
        d4: 67,
        e4: 68,
        f4: 69,
        g4: 70,
        h4: 71,
        a3: 80,
        b3: 81,
        c3: 82,
        d3: 83,
        e3: 84,
        f3: 85,
        g3: 86,
        h3: 87,
        a2: 96,
        b2: 97,
        c2: 98,
        d2: 99,
        e2: 100,
        f2: 101,
        g2: 102,
        h2: 103,
        a1: 112,
        b1: 113,
        c1: 114,
        d1: 115,
        e1: 116,
        f1: 117,
        g1: 118,
        h1: 119
      };
      var ROOKS = {
        w: [
          { square: SQUARES.a1, flag: BITS.QSIDE_CASTLE },
          { square: SQUARES.h1, flag: BITS.KSIDE_CASTLE }
        ],
        b: [
          { square: SQUARES.a8, flag: BITS.QSIDE_CASTLE },
          { square: SQUARES.h8, flag: BITS.KSIDE_CASTLE }
        ]
      };
      var board = new Array(128);
      var kings = { w: EMPTY, b: EMPTY };
      var turn = WHITE;
      var castling = { w: 0, b: 0 };
      var ep_square = EMPTY;
      var half_moves = 0;
      var move_number = 1;
      var history = [];
      var header = {};
      if (typeof fen === "undefined") {
        load(DEFAULT_POSITION);
      } else {
        load(fen);
      }
      function clear(keep_headers) {
        if (typeof keep_headers === "undefined") {
          keep_headers = false;
        }
        board = new Array(128);
        kings = { w: EMPTY, b: EMPTY };
        turn = WHITE;
        castling = { w: 0, b: 0 };
        ep_square = EMPTY;
        half_moves = 0;
        move_number = 1;
        history = [];
        if (!keep_headers) header = {};
        update_setup(generate_fen());
      }
      __name(clear, "clear");
      __name2(clear, "clear");
      function reset() {
        load(DEFAULT_POSITION);
      }
      __name(reset, "reset");
      __name2(reset, "reset");
      function load(fen2, keep_headers) {
        if (typeof keep_headers === "undefined") {
          keep_headers = false;
        }
        var tokens = fen2.split(/\s+/);
        var position = tokens[0];
        var square = 0;
        if (!validate_fen(fen2).valid) {
          return false;
        }
        clear(keep_headers);
        for (var i = 0; i < position.length; i++) {
          var piece = position.charAt(i);
          if (piece === "/") {
            square += 8;
          } else if (is_digit(piece)) {
            square += parseInt(piece, 10);
          } else {
            var color = piece < "a" ? WHITE : BLACK;
            put({ type: piece.toLowerCase(), color }, algebraic(square));
            square++;
          }
        }
        turn = tokens[1];
        if (tokens[2].indexOf("K") > -1) {
          castling.w |= BITS.KSIDE_CASTLE;
        }
        if (tokens[2].indexOf("Q") > -1) {
          castling.w |= BITS.QSIDE_CASTLE;
        }
        if (tokens[2].indexOf("k") > -1) {
          castling.b |= BITS.KSIDE_CASTLE;
        }
        if (tokens[2].indexOf("q") > -1) {
          castling.b |= BITS.QSIDE_CASTLE;
        }
        ep_square = tokens[3] === "-" ? EMPTY : SQUARES[tokens[3]];
        half_moves = parseInt(tokens[4], 10);
        move_number = parseInt(tokens[5], 10);
        update_setup(generate_fen());
        return true;
      }
      __name(load, "load");
      __name2(load, "load");
      function validate_fen(fen2) {
        var errors = {
          0: "No errors.",
          1: "FEN string must contain six space-delimited fields.",
          2: "6th field (move number) must be a positive integer.",
          3: "5th field (half move counter) must be a non-negative integer.",
          4: "4th field (en-passant square) is invalid.",
          5: "3rd field (castling availability) is invalid.",
          6: "2nd field (side to move) is invalid.",
          7: "1st field (piece positions) does not contain 8 '/'-delimited rows.",
          8: "1st field (piece positions) is invalid [consecutive numbers].",
          9: "1st field (piece positions) is invalid [invalid piece].",
          10: "1st field (piece positions) is invalid [row too large].",
          11: "Illegal en-passant square"
        };
        var tokens = fen2.split(/\s+/);
        if (tokens.length !== 6) {
          return { valid: false, error_number: 1, error: errors[1] };
        }
        if (isNaN(tokens[5]) || parseInt(tokens[5], 10) <= 0) {
          return { valid: false, error_number: 2, error: errors[2] };
        }
        if (isNaN(tokens[4]) || parseInt(tokens[4], 10) < 0) {
          return { valid: false, error_number: 3, error: errors[3] };
        }
        if (!/^(-|[abcdefgh][36])$/.test(tokens[3])) {
          return { valid: false, error_number: 4, error: errors[4] };
        }
        if (!/^(KQ?k?q?|Qk?q?|kq?|q|-)$/.test(tokens[2])) {
          return { valid: false, error_number: 5, error: errors[5] };
        }
        if (!/^(w|b)$/.test(tokens[1])) {
          return { valid: false, error_number: 6, error: errors[6] };
        }
        var rows = tokens[0].split("/");
        if (rows.length !== 8) {
          return { valid: false, error_number: 7, error: errors[7] };
        }
        for (var i = 0; i < rows.length; i++) {
          var sum_fields = 0;
          var previous_was_number = false;
          for (var k = 0; k < rows[i].length; k++) {
            if (!isNaN(rows[i][k])) {
              if (previous_was_number) {
                return { valid: false, error_number: 8, error: errors[8] };
              }
              sum_fields += parseInt(rows[i][k], 10);
              previous_was_number = true;
            } else {
              if (!/^[prnbqkPRNBQK]$/.test(rows[i][k])) {
                return { valid: false, error_number: 9, error: errors[9] };
              }
              sum_fields += 1;
              previous_was_number = false;
            }
          }
          if (sum_fields !== 8) {
            return { valid: false, error_number: 10, error: errors[10] };
          }
        }
        if (tokens[3][1] == "3" && tokens[1] == "w" || tokens[3][1] == "6" && tokens[1] == "b") {
          return { valid: false, error_number: 11, error: errors[11] };
        }
        return { valid: true, error_number: 0, error: errors[0] };
      }
      __name(validate_fen, "validate_fen");
      __name2(validate_fen, "validate_fen");
      function generate_fen() {
        var empty = 0;
        var fen2 = "";
        for (var i = SQUARES.a8; i <= SQUARES.h1; i++) {
          if (board[i] == null) {
            empty++;
          } else {
            if (empty > 0) {
              fen2 += empty;
              empty = 0;
            }
            var color = board[i].color;
            var piece = board[i].type;
            fen2 += color === WHITE ? piece.toUpperCase() : piece.toLowerCase();
          }
          if (i + 1 & 136) {
            if (empty > 0) {
              fen2 += empty;
            }
            if (i !== SQUARES.h1) {
              fen2 += "/";
            }
            empty = 0;
            i += 8;
          }
        }
        var cflags = "";
        if (castling[WHITE] & BITS.KSIDE_CASTLE) {
          cflags += "K";
        }
        if (castling[WHITE] & BITS.QSIDE_CASTLE) {
          cflags += "Q";
        }
        if (castling[BLACK] & BITS.KSIDE_CASTLE) {
          cflags += "k";
        }
        if (castling[BLACK] & BITS.QSIDE_CASTLE) {
          cflags += "q";
        }
        cflags = cflags || "-";
        var epflags = ep_square === EMPTY ? "-" : algebraic(ep_square);
        return [fen2, turn, cflags, epflags, half_moves, move_number].join(" ");
      }
      __name(generate_fen, "generate_fen");
      __name2(generate_fen, "generate_fen");
      function set_header(args) {
        for (var i = 0; i < args.length; i += 2) {
          if (typeof args[i] === "string" && typeof args[i + 1] === "string") {
            header[args[i]] = args[i + 1];
          }
        }
        return header;
      }
      __name(set_header, "set_header");
      __name2(set_header, "set_header");
      function update_setup(fen2) {
        if (history.length > 0) return;
        if (fen2 !== DEFAULT_POSITION) {
          header["SetUp"] = "1";
          header["FEN"] = fen2;
        } else {
          delete header["SetUp"];
          delete header["FEN"];
        }
      }
      __name(update_setup, "update_setup");
      __name2(update_setup, "update_setup");
      function get(square) {
        var piece = board[SQUARES[square]];
        return piece ? { type: piece.type, color: piece.color } : null;
      }
      __name(get, "get");
      __name2(get, "get");
      function put(piece, square) {
        if (!("type" in piece && "color" in piece)) {
          return false;
        }
        if (SYMBOLS.indexOf(piece.type.toLowerCase()) === -1) {
          return false;
        }
        if (!(square in SQUARES)) {
          return false;
        }
        var sq = SQUARES[square];
        if (piece.type == KING && !(kings[piece.color] == EMPTY || kings[piece.color] == sq)) {
          return false;
        }
        board[sq] = { type: piece.type, color: piece.color };
        if (piece.type === KING) {
          kings[piece.color] = sq;
        }
        update_setup(generate_fen());
        return true;
      }
      __name(put, "put");
      __name2(put, "put");
      function remove(square) {
        var piece = get(square);
        board[SQUARES[square]] = null;
        if (piece && piece.type === KING) {
          kings[piece.color] = EMPTY;
        }
        update_setup(generate_fen());
        return piece;
      }
      __name(remove, "remove");
      __name2(remove, "remove");
      function build_move(board2, from, to, flags2, promotion) {
        var move = {
          color: turn,
          from,
          to,
          flags: flags2,
          piece: board2[from].type
        };
        if (promotion) {
          move.flags |= BITS.PROMOTION;
          move.promotion = promotion;
        }
        if (board2[to]) {
          move.captured = board2[to].type;
        } else if (flags2 & BITS.EP_CAPTURE) {
          move.captured = PAWN;
        }
        return move;
      }
      __name(build_move, "build_move");
      __name2(build_move, "build_move");
      function generate_moves(options) {
        function add_move(board2, moves2, from, to, flags2) {
          if (board2[from].type === PAWN && (rank(to) === RANK_8 || rank(to) === RANK_1)) {
            var pieces = [QUEEN, ROOK, BISHOP, KNIGHT];
            for (var i2 = 0, len2 = pieces.length; i2 < len2; i2++) {
              moves2.push(build_move(board2, from, to, flags2, pieces[i2]));
            }
          } else {
            moves2.push(build_move(board2, from, to, flags2));
          }
        }
        __name(add_move, "add_move");
        __name2(add_move, "add_move");
        var moves = [];
        var us = turn;
        var them = swap_color(us);
        var second_rank = { b: RANK_7, w: RANK_2 };
        var first_sq = SQUARES.a8;
        var last_sq = SQUARES.h1;
        var single_square = false;
        var legal = typeof options !== "undefined" && "legal" in options ? options.legal : true;
        if (typeof options !== "undefined" && "square" in options) {
          if (options.square in SQUARES) {
            first_sq = last_sq = SQUARES[options.square];
            single_square = true;
          } else {
            return [];
          }
        }
        for (var i = first_sq; i <= last_sq; i++) {
          if (i & 136) {
            i += 7;
            continue;
          }
          var piece = board[i];
          if (piece == null || piece.color !== us) {
            continue;
          }
          if (piece.type === PAWN) {
            var square = i + PAWN_OFFSETS[us][0];
            if (board[square] == null) {
              add_move(board, moves, i, square, BITS.NORMAL);
              var square = i + PAWN_OFFSETS[us][1];
              if (second_rank[us] === rank(i) && board[square] == null) {
                add_move(board, moves, i, square, BITS.BIG_PAWN);
              }
            }
            for (j = 2; j < 4; j++) {
              var square = i + PAWN_OFFSETS[us][j];
              if (square & 136) continue;
              if (board[square] != null && board[square].color === them) {
                add_move(board, moves, i, square, BITS.CAPTURE);
              } else if (square === ep_square) {
                add_move(board, moves, i, ep_square, BITS.EP_CAPTURE);
              }
            }
          } else {
            for (var j = 0, len = PIECE_OFFSETS[piece.type].length; j < len; j++) {
              var offset = PIECE_OFFSETS[piece.type][j];
              var square = i;
              while (true) {
                square += offset;
                if (square & 136) break;
                if (board[square] == null) {
                  add_move(board, moves, i, square, BITS.NORMAL);
                } else {
                  if (board[square].color === us) break;
                  add_move(board, moves, i, square, BITS.CAPTURE);
                  break;
                }
                if (piece.type === "n" || piece.type === "k") break;
              }
            }
          }
        }
        if (!single_square || last_sq === kings[us]) {
          if (castling[us] & BITS.KSIDE_CASTLE) {
            var castling_from = kings[us];
            var castling_to = castling_from + 2;
            if (board[castling_from + 1] == null && board[castling_to] == null && !attacked(them, kings[us]) && !attacked(them, castling_from + 1) && !attacked(them, castling_to)) {
              add_move(board, moves, kings[us], castling_to, BITS.KSIDE_CASTLE);
            }
          }
          if (castling[us] & BITS.QSIDE_CASTLE) {
            var castling_from = kings[us];
            var castling_to = castling_from - 2;
            if (board[castling_from - 1] == null && board[castling_from - 2] == null && board[castling_from - 3] == null && !attacked(them, kings[us]) && !attacked(them, castling_from - 1) && !attacked(them, castling_to)) {
              add_move(board, moves, kings[us], castling_to, BITS.QSIDE_CASTLE);
            }
          }
        }
        if (!legal) {
          return moves;
        }
        var legal_moves = [];
        for (var i = 0, len = moves.length; i < len; i++) {
          make_move(moves[i]);
          if (!king_attacked(us)) {
            legal_moves.push(moves[i]);
          }
          undo_move();
        }
        return legal_moves;
      }
      __name(generate_moves, "generate_moves");
      __name2(generate_moves, "generate_moves");
      function move_to_san(move, sloppy) {
        var output = "";
        if (move.flags & BITS.KSIDE_CASTLE) {
          output = "O-O";
        } else if (move.flags & BITS.QSIDE_CASTLE) {
          output = "O-O-O";
        } else {
          var disambiguator = get_disambiguator(move, sloppy);
          if (move.piece !== PAWN) {
            output += move.piece.toUpperCase() + disambiguator;
          }
          if (move.flags & (BITS.CAPTURE | BITS.EP_CAPTURE)) {
            if (move.piece === PAWN) {
              output += algebraic(move.from)[0];
            }
            output += "x";
          }
          output += algebraic(move.to);
          if (move.flags & BITS.PROMOTION) {
            output += "=" + move.promotion.toUpperCase();
          }
        }
        make_move(move);
        if (in_check()) {
          if (in_checkmate()) {
            output += "#";
          } else {
            output += "+";
          }
        }
        undo_move();
        return output;
      }
      __name(move_to_san, "move_to_san");
      __name2(move_to_san, "move_to_san");
      function stripped_san(move) {
        return move.replace(/=/, "").replace(/[+#]?[?!]*$/, "");
      }
      __name(stripped_san, "stripped_san");
      __name2(stripped_san, "stripped_san");
      function attacked(color, square) {
        for (var i = SQUARES.a8; i <= SQUARES.h1; i++) {
          if (i & 136) {
            i += 7;
            continue;
          }
          if (board[i] == null || board[i].color !== color) continue;
          var piece = board[i];
          var difference = i - square;
          var index = difference + 119;
          if (ATTACKS[index] & 1 << SHIFTS[piece.type]) {
            if (piece.type === PAWN) {
              if (difference > 0) {
                if (piece.color === WHITE) return true;
              } else {
                if (piece.color === BLACK) return true;
              }
              continue;
            }
            if (piece.type === "n" || piece.type === "k") return true;
            var offset = RAYS[index];
            var j = i + offset;
            var blocked = false;
            while (j !== square) {
              if (board[j] != null) {
                blocked = true;
                break;
              }
              j += offset;
            }
            if (!blocked) return true;
          }
        }
        return false;
      }
      __name(attacked, "attacked");
      __name2(attacked, "attacked");
      function king_attacked(color) {
        return attacked(swap_color(color), kings[color]);
      }
      __name(king_attacked, "king_attacked");
      __name2(king_attacked, "king_attacked");
      function in_check() {
        return king_attacked(turn);
      }
      __name(in_check, "in_check");
      __name2(in_check, "in_check");
      function in_checkmate() {
        return in_check() && generate_moves().length === 0;
      }
      __name(in_checkmate, "in_checkmate");
      __name2(in_checkmate, "in_checkmate");
      function in_stalemate() {
        return !in_check() && generate_moves().length === 0;
      }
      __name(in_stalemate, "in_stalemate");
      __name2(in_stalemate, "in_stalemate");
      function insufficient_material() {
        var pieces = {};
        var bishops = [];
        var num_pieces = 0;
        var sq_color = 0;
        for (var i = SQUARES.a8; i <= SQUARES.h1; i++) {
          sq_color = (sq_color + 1) % 2;
          if (i & 136) {
            i += 7;
            continue;
          }
          var piece = board[i];
          if (piece) {
            pieces[piece.type] = piece.type in pieces ? pieces[piece.type] + 1 : 1;
            if (piece.type === BISHOP) {
              bishops.push(sq_color);
            }
            num_pieces++;
          }
        }
        if (num_pieces === 2) {
          return true;
        } else if (
          /* k vs. kn .... or .... k vs. kb */
          num_pieces === 3 && (pieces[BISHOP] === 1 || pieces[KNIGHT] === 1)
        ) {
          return true;
        } else if (num_pieces === pieces[BISHOP] + 2) {
          var sum = 0;
          var len = bishops.length;
          for (var i = 0; i < len; i++) {
            sum += bishops[i];
          }
          if (sum === 0 || sum === len) {
            return true;
          }
        }
        return false;
      }
      __name(insufficient_material, "insufficient_material");
      __name2(insufficient_material, "insufficient_material");
      function in_threefold_repetition() {
        var moves = [];
        var positions = {};
        var repetition = false;
        while (true) {
          var move = undo_move();
          if (!move) break;
          moves.push(move);
        }
        while (true) {
          var fen2 = generate_fen().split(" ").slice(0, 4).join(" ");
          positions[fen2] = fen2 in positions ? positions[fen2] + 1 : 1;
          if (positions[fen2] >= 3) {
            repetition = true;
          }
          if (!moves.length) {
            break;
          }
          make_move(moves.pop());
        }
        return repetition;
      }
      __name(in_threefold_repetition, "in_threefold_repetition");
      __name2(in_threefold_repetition, "in_threefold_repetition");
      function push(move) {
        history.push({
          move,
          kings: { b: kings.b, w: kings.w },
          turn,
          castling: { b: castling.b, w: castling.w },
          ep_square,
          half_moves,
          move_number
        });
      }
      __name(push, "push");
      __name2(push, "push");
      function make_move(move) {
        var us = turn;
        var them = swap_color(us);
        push(move);
        board[move.to] = board[move.from];
        board[move.from] = null;
        if (move.flags & BITS.EP_CAPTURE) {
          if (turn === BLACK) {
            board[move.to - 16] = null;
          } else {
            board[move.to + 16] = null;
          }
        }
        if (move.flags & BITS.PROMOTION) {
          board[move.to] = { type: move.promotion, color: us };
        }
        if (board[move.to].type === KING) {
          kings[board[move.to].color] = move.to;
          if (move.flags & BITS.KSIDE_CASTLE) {
            var castling_to = move.to - 1;
            var castling_from = move.to + 1;
            board[castling_to] = board[castling_from];
            board[castling_from] = null;
          } else if (move.flags & BITS.QSIDE_CASTLE) {
            var castling_to = move.to + 1;
            var castling_from = move.to - 2;
            board[castling_to] = board[castling_from];
            board[castling_from] = null;
          }
          castling[us] = "";
        }
        if (castling[us]) {
          for (var i = 0, len = ROOKS[us].length; i < len; i++) {
            if (move.from === ROOKS[us][i].square && castling[us] & ROOKS[us][i].flag) {
              castling[us] ^= ROOKS[us][i].flag;
              break;
            }
          }
        }
        if (castling[them]) {
          for (var i = 0, len = ROOKS[them].length; i < len; i++) {
            if (move.to === ROOKS[them][i].square && castling[them] & ROOKS[them][i].flag) {
              castling[them] ^= ROOKS[them][i].flag;
              break;
            }
          }
        }
        if (move.flags & BITS.BIG_PAWN) {
          if (turn === "b") {
            ep_square = move.to - 16;
          } else {
            ep_square = move.to + 16;
          }
        } else {
          ep_square = EMPTY;
        }
        if (move.piece === PAWN) {
          half_moves = 0;
        } else if (move.flags & (BITS.CAPTURE | BITS.EP_CAPTURE)) {
          half_moves = 0;
        } else {
          half_moves++;
        }
        if (turn === BLACK) {
          move_number++;
        }
        turn = swap_color(turn);
      }
      __name(make_move, "make_move");
      __name2(make_move, "make_move");
      function undo_move() {
        var old = history.pop();
        if (old == null) {
          return null;
        }
        var move = old.move;
        kings = old.kings;
        turn = old.turn;
        castling = old.castling;
        ep_square = old.ep_square;
        half_moves = old.half_moves;
        move_number = old.move_number;
        var us = turn;
        var them = swap_color(turn);
        board[move.from] = board[move.to];
        board[move.from].type = move.piece;
        board[move.to] = null;
        if (move.flags & BITS.CAPTURE) {
          board[move.to] = { type: move.captured, color: them };
        } else if (move.flags & BITS.EP_CAPTURE) {
          var index;
          if (us === BLACK) {
            index = move.to - 16;
          } else {
            index = move.to + 16;
          }
          board[index] = { type: PAWN, color: them };
        }
        if (move.flags & (BITS.KSIDE_CASTLE | BITS.QSIDE_CASTLE)) {
          var castling_to, castling_from;
          if (move.flags & BITS.KSIDE_CASTLE) {
            castling_to = move.to + 1;
            castling_from = move.to - 1;
          } else if (move.flags & BITS.QSIDE_CASTLE) {
            castling_to = move.to - 2;
            castling_from = move.to + 1;
          }
          board[castling_to] = board[castling_from];
          board[castling_from] = null;
        }
        return move;
      }
      __name(undo_move, "undo_move");
      __name2(undo_move, "undo_move");
      function get_disambiguator(move, sloppy) {
        var moves = generate_moves({ legal: !sloppy });
        var from = move.from;
        var to = move.to;
        var piece = move.piece;
        var ambiguities = 0;
        var same_rank = 0;
        var same_file = 0;
        for (var i = 0, len = moves.length; i < len; i++) {
          var ambig_from = moves[i].from;
          var ambig_to = moves[i].to;
          var ambig_piece = moves[i].piece;
          if (piece === ambig_piece && from !== ambig_from && to === ambig_to) {
            ambiguities++;
            if (rank(from) === rank(ambig_from)) {
              same_rank++;
            }
            if (file(from) === file(ambig_from)) {
              same_file++;
            }
          }
        }
        if (ambiguities > 0) {
          if (same_rank > 0 && same_file > 0) {
            return algebraic(from);
          } else if (same_file > 0) {
            return algebraic(from).charAt(1);
          } else {
            return algebraic(from).charAt(0);
          }
        }
        return "";
      }
      __name(get_disambiguator, "get_disambiguator");
      __name2(get_disambiguator, "get_disambiguator");
      function ascii() {
        var s = "   +------------------------+\n";
        for (var i = SQUARES.a8; i <= SQUARES.h1; i++) {
          if (file(i) === 0) {
            s += " " + "87654321"[rank(i)] + " |";
          }
          if (board[i] == null) {
            s += " . ";
          } else {
            var piece = board[i].type;
            var color = board[i].color;
            var symbol = color === WHITE ? piece.toUpperCase() : piece.toLowerCase();
            s += " " + symbol + " ";
          }
          if (i + 1 & 136) {
            s += "|\n";
            i += 8;
          }
        }
        s += "   +------------------------+\n";
        s += "     a  b  c  d  e  f  g  h\n";
        return s;
      }
      __name(ascii, "ascii");
      __name2(ascii, "ascii");
      function move_from_san(move, sloppy) {
        var clean_move = stripped_san(move);
        if (sloppy) {
          var matches = clean_move.match(
            /([pnbrqkPNBRQK])?([a-h][1-8])x?-?([a-h][1-8])([qrbnQRBN])?/
          );
          if (matches) {
            var piece = matches[1];
            var from = matches[2];
            var to = matches[3];
            var promotion = matches[4];
          }
        }
        var moves = generate_moves();
        for (var i = 0, len = moves.length; i < len; i++) {
          if (clean_move === stripped_san(move_to_san(moves[i])) || sloppy && clean_move === stripped_san(move_to_san(moves[i], true))) {
            return moves[i];
          } else {
            if (matches && (!piece || piece.toLowerCase() == moves[i].piece) && SQUARES[from] == moves[i].from && SQUARES[to] == moves[i].to && (!promotion || promotion.toLowerCase() == moves[i].promotion)) {
              return moves[i];
            }
          }
        }
        return null;
      }
      __name(move_from_san, "move_from_san");
      __name2(move_from_san, "move_from_san");
      function rank(i) {
        return i >> 4;
      }
      __name(rank, "rank");
      __name2(rank, "rank");
      function file(i) {
        return i & 15;
      }
      __name(file, "file");
      __name2(file, "file");
      function algebraic(i) {
        var f = file(i), r = rank(i);
        return "abcdefgh".substring(f, f + 1) + "87654321".substring(r, r + 1);
      }
      __name(algebraic, "algebraic");
      __name2(algebraic, "algebraic");
      function swap_color(c) {
        return c === WHITE ? BLACK : WHITE;
      }
      __name(swap_color, "swap_color");
      __name2(swap_color, "swap_color");
      function is_digit(c) {
        return "0123456789".indexOf(c) !== -1;
      }
      __name(is_digit, "is_digit");
      __name2(is_digit, "is_digit");
      function make_pretty(ugly_move) {
        var move = clone(ugly_move);
        move.san = move_to_san(move, false);
        move.to = algebraic(move.to);
        move.from = algebraic(move.from);
        var flags2 = "";
        for (var flag in BITS) {
          if (BITS[flag] & move.flags) {
            flags2 += FLAGS[flag];
          }
        }
        move.flags = flags2;
        return move;
      }
      __name(make_pretty, "make_pretty");
      __name2(make_pretty, "make_pretty");
      function clone(obj) {
        var dupe = obj instanceof Array ? [] : {};
        for (var property in obj) {
          if (typeof property === "object") {
            dupe[property] = clone(obj[property]);
          } else {
            dupe[property] = obj[property];
          }
        }
        return dupe;
      }
      __name(clone, "clone");
      __name2(clone, "clone");
      function trim(str) {
        return str.replace(/^\s+|\s+$/g, "");
      }
      __name(trim, "trim");
      __name2(trim, "trim");
      function perft(depth) {
        var moves = generate_moves({ legal: false });
        var nodes = 0;
        var color = turn;
        for (var i = 0, len = moves.length; i < len; i++) {
          make_move(moves[i]);
          if (!king_attacked(color)) {
            if (depth - 1 > 0) {
              var child_nodes = perft(depth - 1);
              nodes += child_nodes;
            } else {
              nodes++;
            }
          }
          undo_move();
        }
        return nodes;
      }
      __name(perft, "perft");
      __name2(perft, "perft");
      return {
        /***************************************************************************
         * PUBLIC CONSTANTS (is there a better way to do this?)
         **************************************************************************/
        WHITE,
        BLACK,
        PAWN,
        KNIGHT,
        BISHOP,
        ROOK,
        QUEEN,
        KING,
        SQUARES: (function() {
          var keys = [];
          for (var i = SQUARES.a8; i <= SQUARES.h1; i++) {
            if (i & 136) {
              i += 7;
              continue;
            }
            keys.push(algebraic(i));
          }
          return keys;
        })(),
        FLAGS,
        /***************************************************************************
         * PUBLIC API
         **************************************************************************/
        load: /* @__PURE__ */ __name2(function(fen2) {
          return load(fen2);
        }, "load"),
        reset: /* @__PURE__ */ __name2(function() {
          return reset();
        }, "reset"),
        moves: /* @__PURE__ */ __name2(function(options) {
          var ugly_moves = generate_moves(options);
          var moves = [];
          for (var i = 0, len = ugly_moves.length; i < len; i++) {
            if (typeof options !== "undefined" && "verbose" in options && options.verbose) {
              moves.push(make_pretty(ugly_moves[i]));
            } else {
              moves.push(move_to_san(ugly_moves[i], false));
            }
          }
          return moves;
        }, "moves"),
        in_check: /* @__PURE__ */ __name2(function() {
          return in_check();
        }, "in_check"),
        in_checkmate: /* @__PURE__ */ __name2(function() {
          return in_checkmate();
        }, "in_checkmate"),
        in_stalemate: /* @__PURE__ */ __name2(function() {
          return in_stalemate();
        }, "in_stalemate"),
        in_draw: /* @__PURE__ */ __name2(function() {
          return half_moves >= 100 || in_stalemate() || insufficient_material() || in_threefold_repetition();
        }, "in_draw"),
        insufficient_material: /* @__PURE__ */ __name2(function() {
          return insufficient_material();
        }, "insufficient_material"),
        in_threefold_repetition: /* @__PURE__ */ __name2(function() {
          return in_threefold_repetition();
        }, "in_threefold_repetition"),
        game_over: /* @__PURE__ */ __name2(function() {
          return half_moves >= 100 || in_checkmate() || in_stalemate() || insufficient_material() || in_threefold_repetition();
        }, "game_over"),
        validate_fen: /* @__PURE__ */ __name2(function(fen2) {
          return validate_fen(fen2);
        }, "validate_fen"),
        fen: /* @__PURE__ */ __name2(function() {
          return generate_fen();
        }, "fen"),
        board: /* @__PURE__ */ __name2(function() {
          var output = [], row = [];
          for (var i = SQUARES.a8; i <= SQUARES.h1; i++) {
            if (board[i] == null) {
              row.push(null);
            } else {
              row.push({ type: board[i].type, color: board[i].color });
            }
            if (i + 1 & 136) {
              output.push(row);
              row = [];
              i += 8;
            }
          }
          return output;
        }, "board"),
        pgn: /* @__PURE__ */ __name2(function(options) {
          var newline = typeof options === "object" && typeof options.newline_char === "string" ? options.newline_char : "\n";
          var max_width = typeof options === "object" && typeof options.max_width === "number" ? options.max_width : 0;
          var result = [];
          var header_exists = false;
          for (var i in header) {
            result.push("[" + i + ' "' + header[i] + '"]' + newline);
            header_exists = true;
          }
          if (header_exists && history.length) {
            result.push(newline);
          }
          var reversed_history = [];
          while (history.length > 0) {
            reversed_history.push(undo_move());
          }
          var moves = [];
          var move_string = "";
          while (reversed_history.length > 0) {
            var move = reversed_history.pop();
            if (!history.length && move.color === "b") {
              move_string = move_number + ". ...";
            } else if (move.color === "w") {
              if (move_string.length) {
                moves.push(move_string);
              }
              move_string = move_number + ".";
            }
            move_string = move_string + " " + move_to_san(move, false);
            make_move(move);
          }
          if (move_string.length) {
            moves.push(move_string);
          }
          if (typeof header.Result !== "undefined") {
            moves.push(header.Result);
          }
          if (max_width === 0) {
            return result.join("") + moves.join(" ");
          }
          var current_width = 0;
          for (var i = 0; i < moves.length; i++) {
            if (current_width + moves[i].length > max_width && i !== 0) {
              if (result[result.length - 1] === " ") {
                result.pop();
              }
              result.push(newline);
              current_width = 0;
            } else if (i !== 0) {
              result.push(" ");
              current_width++;
            }
            result.push(moves[i]);
            current_width += moves[i].length;
          }
          return result.join("");
        }, "pgn"),
        load_pgn: /* @__PURE__ */ __name2(function(pgn, options) {
          var sloppy = typeof options !== "undefined" && "sloppy" in options ? options.sloppy : false;
          function mask(str) {
            return str.replace(/\\/g, "\\");
          }
          __name(mask, "mask");
          __name2(mask, "mask");
          function has_keys(object) {
            for (var key2 in object) {
              return true;
            }
            return false;
          }
          __name(has_keys, "has_keys");
          __name2(has_keys, "has_keys");
          function parse_pgn_header(header2, options2) {
            var newline_char2 = typeof options2 === "object" && typeof options2.newline_char === "string" ? options2.newline_char : "\r?\n";
            var header_obj = {};
            var headers2 = header2.split(new RegExp(mask(newline_char2)));
            var key2 = "";
            var value = "";
            for (var i = 0; i < headers2.length; i++) {
              key2 = headers2[i].replace(/^\[([A-Z][A-Za-z]*)\s.*\]$/, "$1");
              value = headers2[i].replace(/^\[[A-Za-z]+\s"(.*)"\]$/, "$1");
              if (trim(key2).length > 0) {
                header_obj[key2] = value;
              }
            }
            return header_obj;
          }
          __name(parse_pgn_header, "parse_pgn_header");
          __name2(parse_pgn_header, "parse_pgn_header");
          var newline_char = typeof options === "object" && typeof options.newline_char === "string" ? options.newline_char : "\r?\n";
          var header_regex = new RegExp(
            "^(\\[((?:" + mask(newline_char) + ")|.)*\\])(?:" + mask(newline_char) + "){2}"
          );
          var header_string = header_regex.test(pgn) ? header_regex.exec(pgn)[1] : "";
          reset();
          var headers = parse_pgn_header(header_string, options);
          for (var key in headers) {
            set_header([key, headers[key]]);
          }
          if (headers["SetUp"] === "1") {
            if (!("FEN" in headers && load(headers["FEN"], true))) {
              return false;
            }
          }
          var ms = pgn.replace(header_string, "").replace(new RegExp(mask(newline_char), "g"), " ");
          ms = ms.replace(/(\{[^}]+\})+?/g, "");
          var rav_regex = /(\([^\(\)]+\))+?/g;
          while (rav_regex.test(ms)) {
            ms = ms.replace(rav_regex, "");
          }
          ms = ms.replace(/\d+\.(\.\.)?/g, "");
          ms = ms.replace(/\.\.\./g, "");
          ms = ms.replace(/\$\d+/g, "");
          var moves = trim(ms).split(new RegExp(/\s+/));
          moves = moves.join(",").replace(/,,+/g, ",").split(",");
          var move = "";
          for (var half_move = 0; half_move < moves.length - 1; half_move++) {
            move = move_from_san(moves[half_move], sloppy);
            if (move == null) {
              return false;
            } else {
              make_move(move);
            }
          }
          move = moves[moves.length - 1];
          if (POSSIBLE_RESULTS.indexOf(move) > -1) {
            if (has_keys(header) && typeof header.Result === "undefined") {
              set_header(["Result", move]);
            }
          } else {
            move = move_from_san(move, sloppy);
            if (move == null) {
              return false;
            } else {
              make_move(move);
            }
          }
          return true;
        }, "load_pgn"),
        header: /* @__PURE__ */ __name2(function() {
          return set_header(arguments);
        }, "header"),
        ascii: /* @__PURE__ */ __name2(function() {
          return ascii();
        }, "ascii"),
        turn: /* @__PURE__ */ __name2(function() {
          return turn;
        }, "turn"),
        move: /* @__PURE__ */ __name2(function(move, options) {
          var sloppy = typeof options !== "undefined" && "sloppy" in options ? options.sloppy : false;
          var move_obj = null;
          if (typeof move === "string") {
            move_obj = move_from_san(move, sloppy);
          } else if (typeof move === "object") {
            var moves = generate_moves();
            for (var i = 0, len = moves.length; i < len; i++) {
              if (move.from === algebraic(moves[i].from) && move.to === algebraic(moves[i].to) && (!("promotion" in moves[i]) || move.promotion === moves[i].promotion)) {
                move_obj = moves[i];
                break;
              }
            }
          }
          if (!move_obj) {
            return null;
          }
          var pretty_move = make_pretty(move_obj);
          make_move(move_obj);
          return pretty_move;
        }, "move"),
        undo: /* @__PURE__ */ __name2(function() {
          var move = undo_move();
          return move ? make_pretty(move) : null;
        }, "undo"),
        clear: /* @__PURE__ */ __name2(function() {
          return clear();
        }, "clear"),
        put: /* @__PURE__ */ __name2(function(piece, square) {
          return put(piece, square);
        }, "put"),
        get: /* @__PURE__ */ __name2(function(square) {
          return get(square);
        }, "get"),
        remove: /* @__PURE__ */ __name2(function(square) {
          return remove(square);
        }, "remove"),
        perft: /* @__PURE__ */ __name2(function(depth) {
          return perft(depth);
        }, "perft"),
        square_color: /* @__PURE__ */ __name2(function(square) {
          if (square in SQUARES) {
            var sq_0x88 = SQUARES[square];
            return (rank(sq_0x88) + file(sq_0x88)) % 2 === 0 ? "light" : "dark";
          }
          return null;
        }, "square_color"),
        history: /* @__PURE__ */ __name2(function(options) {
          var reversed_history = [];
          var move_history = [];
          var verbose = typeof options !== "undefined" && "verbose" in options && options.verbose;
          while (history.length > 0) {
            reversed_history.push(undo_move());
          }
          while (reversed_history.length > 0) {
            var move = reversed_history.pop();
            if (verbose) {
              move_history.push(make_pretty(move));
            } else {
              move_history.push(move_to_san(move));
            }
            make_move(move);
          }
          return move_history;
        }, "history")
      };
    }, "Chess");
    if (typeof exports !== "undefined") exports.Chess = Chess2;
    if (typeof define !== "undefined")
      define(function() {
        return Chess2;
      });
  }
});
function puedeMatar(fen, c) {
  const L = fen.split(" ")[0].replace(c === "w" ? /[^PNBRQ]/g : /[^pnbrq]/g, "").toLowerCase(), n = /* @__PURE__ */ __name2((x) => L.split(x).length - 1, "n");
  return /[pqr]/.test(L) || n("b") > 1 || n("b") > 0 && n("n") > 0 || n("n") > 2;
}
__name(puedeMatar, "puedeMatar");
function vista(p, yo) {
  const color = p.blancas === yo ? "w" : "b", t = turnoDe(p), usado = corre(p) ? Date.now() - p.desde : 0;
  return {
    id: p.id,
    rev: p.rev,
    color,
    rival: color === "w" ? p.nombre_n : p.nombre_b,
    base: p.base,
    inc: p.inc,
    jugadas: p.jugadas,
    relojes: p.relojes,
    w: Math.max(0, p.reloj_b - (t === "w" ? usado : 0)),
    b: Math.max(0, p.reloj_n - (t === "b" ? usado : 0)),
    activa: !!p.activa,
    res: p.res,
    motivo: p.motivo,
    tablas: p.tablas,
    creada: p.creada
  };
}
__name(vista, "vista");
function accionesPartidas({ Falla: Falla2, json: json2, cuerpo: cuerpo2, sesion: sesion2, limite: limite2, leerUsuario: leerUsuario2, sonAmigos: sonAmigos2, marcarVisto: marcarVisto2 }) {
  async function amigo(db, yo, usuario) {
    const c = await db.prepare("SELECT id, nombre FROM cuentas WHERE usuario = ?").bind(leerUsuario2(usuario).usuario).first();
    if (!c) throw new Falla2(404, "usuario-no-existe");
    if (c.id === yo || !await sonAmigos2(db, yo, c.id)) throw new Falla2(403, "no-son-amigos");
    return c;
  }
  __name(amigo, "amigo");
  __name2(amigo, "amigo");
  const activaEntre = /* @__PURE__ */ __name2((db, a, b) => db.prepare(`SELECT id FROM partidas WHERE blancas = ?1 AND negras = ?2 AND activa = 1
    UNION ALL SELECT id FROM partidas WHERE blancas = ?2 AND negras = ?1 AND activa = 1 LIMIT 1`).bind(a, b).first(), "activaEntre");
  async function leer(db, id, yo) {
    const p = typeof id === "string" && await db.prepare("SELECT * FROM partidas WHERE id = ?").bind(id).first();
    if (!p || p.blancas !== yo && p.negras !== yo) throw new Falla2(404, "no-hay-partida");
    return p;
  }
  __name(leer, "leer");
  __name2(leer, "leer");
  async function cambiar(db, p, c) {
    const k = Object.keys(c);
    const r = await db.prepare(`UPDATE partidas SET rev = rev + 1, ${k.map((x) => x + " = ?").join(", ")} WHERE id = ? AND rev = ? RETURNING rev`).bind(...k.map((x) => c[x]), p.id, p.rev).first();
    return r ? { ...p, ...c, rev: r.rev } : null;
  }
  __name(cambiar, "cambiar");
  __name2(cambiar, "cambiar");
  const fin = /* @__PURE__ */ __name2((res, motivo, mas) => ({ activa: 0, res, motivo, tablas: "", ...mas }), "fin");
  async function vigente(db, p, yo) {
    if (Date.now() < bandera(p)) return p;
    const t = turnoDe(p), f = porTiempo(p.fen, t);
    return await cambiar(db, p, fin(f.res, f.motivo, { [t === "w" ? "reloj_b" : "reloj_n"]: 0 })) || leer(db, p.id, yo);
  }
  __name(vigente, "vigente");
  __name2(vigente, "vigente");
  async function nueva(db, r, blancas) {
    const inicio = new import_chess_min.Chess().fen(), ahora = Date.now(), id = [...crypto.getRandomValues(new Uint8Array(8))].map((x2) => x2.toString(16).padStart(2, "0")).join("");
    const w = blancas === r.de, ms = r.base * 1e3;
    const x = await db.prepare(`INSERT INTO partidas (id, rev, blancas, negras, nombre_b, nombre_n, base, inc, jugadas, n, fen, pos, relojes, reloj_b, reloj_n, desde, activa, res, motivo, tablas, visto_b, visto_n, creada)
      SELECT ?1, 1, ?2, ?3, ?4, ?5, ?6, ?7, '', 0, ?8, ?9, '', ?10, ?10, ?11, 1, '*', '', '', 0, 0, ?11
      WHERE NOT EXISTS (SELECT 1 FROM partidas WHERE activa = 1 AND blancas = ?2 AND negras = ?3) AND NOT EXISTS (SELECT 1 FROM partidas WHERE activa = 1 AND blancas = ?3 AND negras = ?2)
      RETURNING id`).bind(
      id,
      w ? r.de : r.para,
      w ? r.para : r.de,
      w ? r.de_nombre : r.para_nombre,
      w ? r.para_nombre : r.de_nombre,
      r.base,
      r.inc,
      inicio,
      JSON.stringify([clavePos(inicio)]),
      ms,
      ahora
    ).first();
    return x ? x.id : (await activaEntre(db, r.de, r.para))?.id;
  }
  __name(nueva, "nueva");
  __name2(nueva, "nueva");
  async function aceptar(db, de, para) {
    const r = await db.prepare("DELETE FROM retos WHERE de = ? AND para = ? AND vence > ? RETURNING *").bind(de, para, Date.now()).first();
    if (!r) return null;
    await db.prepare("DELETE FROM retos WHERE de = ? AND para = ?").bind(para, de).run();
    const deBlancas = r.color === "w" || r.color === "r" && crypto.getRandomValues(new Uint8Array(1))[0] < 128;
    return nueva(db, r, deBlancas ? de : para);
  }
  __name(aceptar, "aceptar");
  __name2(aceptar, "aceptar");
  async function avisos(db, yo) {
    const ahora = Date.now();
    const [R, P] = await db.batch([
      db.prepare("SELECT * FROM retos WHERE para = ?1 UNION ALL SELECT * FROM retos WHERE de = ?1").bind(yo),
      db.prepare(`SELECT * FROM partidas WHERE blancas = ?1 AND (activa = 1 OR visto_b = 0) UNION ALL
        SELECT * FROM partidas WHERE negras = ?1 AND (activa = 1 OR visto_n = 0)`).bind(yo)
    ]);
    const retos = R.results.filter((r) => r.vence > ahora), dato = /* @__PURE__ */ __name2((r) => ({ color: r.color, base: r.base, inc: r.inc, fecha: r.fecha }), "dato");
    const o = {
      recibidos: retos.filter((r) => r.para === yo).map((r) => ({ nombre: r.de_nombre, ...dato(r) })),
      enviados: retos.filter((r) => r.de === yo).map((r) => ({ nombre: r.para_nombre, ...dato(r) })),
      partidas: P.results.map((p) => {
        const v = p.blancas === yo ? "w" : "b";
        return { id: p.id, rival: v === "w" ? p.nombre_n : p.nombre_b, color: v, base: p.base, inc: p.inc, n: p.n, activa: !!p.activa, teToca: !!p.activa && turnoDe(p) === v, creada: p.creada };
      })
    };
    let h = 5381;
    for (const c of JSON.stringify(o)) h = (h * 33 ^ c.charCodeAt(0)) >>> 0;
    return { ...o, firma: h.toString(36) };
  }
  __name(avisos, "avisos");
  __name2(avisos, "avisos");
  return {
    // Reta a un amigo. Si ya hay una partida entre los dos, o él ya me había retado igual, devuelve esa partida
    async "reto-crear"({ db, request }) {
      const s = await sesion2(db, request), o = await cuerpo2(request), c = await amigo(db, s.cuenta, o.usuario), ahora = Date.now();
      const base = Number(o.base), inc = Number(o.inc);
      if (!["w", "b", "r"].includes(o.color) || !Number.isInteger(base) || base !== 0 && (base < 30 || base > 10800) || !Number.isInteger(inc) || inc < 0 || inc > 60) throw new Falla2(400, "datos-invalidos");
      await limite2(db, `r:${s.cuenta}`, 60, HORA);
      const hay = await activaEntre(db, s.cuenta, c.id);
      if (hay) return json2({ partida: hay.id });
      const suyo = await db.prepare("SELECT base, inc, color FROM retos WHERE de = ? AND para = ? AND vence > ?").bind(c.id, s.cuenta, ahora).first();
      if (suyo && suyo.base === base && suyo.inc === inc && (suyo.color === "r" || o.color === "r" || suyo.color !== o.color)) {
        const id = await aceptar(db, c.id, s.cuenta);
        if (id) return json2({ partida: id });
      }
      const { n } = await db.prepare("SELECT (SELECT COUNT(*) FROM partidas WHERE blancas = ?1 AND activa = 1) + (SELECT COUNT(*) FROM partidas WHERE negras = ?1 AND activa = 1) AS n").bind(s.cuenta).first();
      if (n >= MAX_ACTIVAS) throw new Falla2(403, "muchas-partidas");
      const yo = await db.prepare("SELECT nombre FROM cuentas WHERE id = ?").bind(s.cuenta).first();
      await db.batch([
        db.prepare("DELETE FROM retos WHERE vence < ?").bind(ahora),
        // las terminadas ya están en el historial de cada uno; las abandonadas no se guardan para siempre
        db.prepare("DELETE FROM partidas WHERE (blancas = ?1 OR negras = ?1) AND ((activa = 0 AND desde < ?2) OR desde < ?3)").bind(s.cuenta, ahora - 30 * DIA, ahora - 60 * DIA),
        db.prepare("INSERT OR REPLACE INTO retos (de, para, de_nombre, para_nombre, color, base, inc, fecha, vence) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(s.cuenta, c.id, yo.nombre, c.nombre, o.color, base, inc, ahora, ahora + (base ? HORA : 7 * DIA))
      ]);
      return json2({ nombre: c.nombre });
    },
    async "reto-cancelar"({ db, request }) {
      const s = await sesion2(db, request), { usuario } = leerUsuario2((await cuerpo2(request)).usuario);
      await db.prepare("DELETE FROM retos WHERE de = ? AND para = (SELECT id FROM cuentas WHERE usuario = ?)").bind(s.cuenta, usuario).run();
      return json2({ ok: true });
    },
    async "reto-responder"({ db, request }) {
      const s = await sesion2(db, request), o = await cuerpo2(request);
      if (!o.si) {
        await db.prepare("DELETE FROM retos WHERE para = ? AND de = (SELECT id FROM cuentas WHERE usuario = ?)").bind(s.cuenta, leerUsuario2(o.usuario).usuario).run();
        return json2({ ok: true });
      }
      const c = await amigo(db, s.cuenta, o.usuario), id = await aceptar(db, c.id, s.cuenta) || (await activaEntre(db, s.cuenta, c.id))?.id;
      if (!id) throw new Falla2(404, "sin-reto");
      return json2({ partida: id });
    },
    // Espera de fondo con la app abierta: retos y partidas. Contesta en cuanto algo cambia respecto a "firma"
    async "partida-avisos"({ db, request }) {
      const s = await sesion2(db, request), { firma } = await cuerpo2(request);
      await marcarVisto2(db, s.cuenta);
      let a = await avisos(db, s.cuenta);
      for (let i = 0; i < VUELTAS_AVISOS && a.firma === firma; i++) {
        await espera(PAUSA_AVISOS);
        a = await avisos(db, s.cuenta);
      }
      return json2(a);
    },
    // Estado de una partida. Con "rev" espera a que haya algo más nuevo
    async "partida-ver"({ db, request }) {
      const s = await sesion2(db, request), { id, rev, visto } = await cuerpo2(request);
      await marcarVisto2(db, s.cuenta);
      let p = await vigente(db, await leer(db, id, s.cuenta), s.cuenta);
      for (let i = 0; i < VUELTAS_VER && p.activa && p.rev === rev; i++) {
        await espera(PAUSA_VER);
        const r = await db.prepare("SELECT rev FROM partidas WHERE id = ?").bind(id).first();
        if (!r) throw new Falla2(404, "no-hay-partida");
        if (r.rev !== p.rev || Date.now() >= bandera(p)) p = await vigente(db, await leer(db, id, s.cuenta), s.cuenta);
      }
      const mio = p.blancas === s.cuenta ? "visto_b" : "visto_n";
      if (visto && !p.activa && !p[mio]) await db.prepare(`UPDATE partidas SET ${mio} = 1 WHERE id = ?`).bind(id).run();
      const v = await db.prepare("SELECT visto FROM presencia WHERE cuenta = ?").bind(p.blancas === s.cuenta ? p.negras : p.blancas).first();
      return json2({ ...vista(p, s.cuenta), rivalHace: v ? Date.now() - v.visto : null });
    },
    // {id, n: jugadas que ya había, jugada: "e2e4" o "e7e8q", uso: ms que pensó según su navegador}
    async "partida-mover"({ db, request }) {
      const ahora = Date.now(), s = await sesion2(db, request), o = await cuerpo2(request);
      let p = await leer(db, o.id, s.cuenta);
      const yo = p.blancas === s.cuenta ? "w" : "b";
      if (typeof o.jugada !== "string" || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(o.jugada)) throw new Falla2(400, "datos-invalidos");
      if (p.n === o.n + 1 && p.jugadas.split(" ").pop() === o.jugada) return json2(vista(p, s.cuenta));
      if (!p.activa || p.n !== o.n || turnoDe(p) !== yo) return json2(vista(p, s.cuenta));
      const mi = yo === "w" ? "reloj_b" : "reloj_n", c = {};
      let queda = p[mi];
      if (corre(p)) {
        const paso = ahora - p.desde, uso = Number.isFinite(o.uso) ? o.uso : paso;
        queda -= paso - Math.min(GRACIA, Math.max(0, paso - uso));
        if (queda <= 0) {
          const f = porTiempo(p.fen, yo);
          p = await cambiar(db, p, fin(f.res, f.motivo, { [mi]: 0 })) || await leer(db, p.id, s.cuenta);
          return json2(vista(p, s.cuenta));
        }
      }
      const g = new import_chess_min.Chess(p.fen), m = g.move({ from: o.jugada.slice(0, 2), to: o.jugada.slice(2, 4), promotion: o.jugada[4] || "q" });
      if (!m) throw new Falla2(400, "jugada-ilegal");
      if (p.base && p.n >= 2) queda += p.inc * 1e3;
      const fen = g.fen(), pos = m.captured || m.piece === "p" ? [] : JSON.parse(p.pos);
      pos.push(clavePos(fen));
      Object.assign(c, { jugadas: (p.jugadas ? p.jugadas + " " : "") + m.from + m.to + (m.promotion || ""), n: p.n + 1, fen, pos: JSON.stringify(pos), desde: ahora, [mi]: queda, tablas: p.tablas === yo ? yo : "" });
      if (p.base) c.relojes = (p.relojes ? p.relojes + " " : "") + Math.round(queda / 100);
      const T = /* @__PURE__ */ __name2((motivo) => Object.assign(c, fin("1/2-1/2", motivo)), "T");
      if (g.in_checkmate()) Object.assign(c, fin(yo === "w" ? "1-0" : "0-1", "mate"));
      else if (g.in_stalemate()) T("ahogado");
      else if (g.insufficient_material()) T("material");
      else if (pos.filter((x) => x === clavePos(fen)).length >= 3) T("repeticion");
      else if (+fen.split(" ")[4] >= 100 || c.n >= MAX_JUGADAS) T("50");
      let r = await cambiar(db, p, c);
      if (!r) {
        const q = await leer(db, p.id, s.cuenta);
        r = q.activa && q.n === p.n ? await cambiar(db, q, c) || await leer(db, p.id, s.cuenta) : q;
      }
      return json2(vista(r, s.cuenta));
    },
    // que: rendirse | tablas (ofrecer o aceptar) | no-tablas | cancelar (antes de que los dos hayan movido)
    async "partida-accion"({ db, request }) {
      const s = await sesion2(db, request), o = await cuerpo2(request);
      for (let i = 0; i < 3; i++) {
        const p = await vigente(db, await leer(db, o.id, s.cuenta), s.cuenta), yo = p.blancas === s.cuenta ? "w" : "b";
        if (!p.activa) return json2(vista(p, s.cuenta));
        let c;
        if (o.que === "rendirse") c = p.n < 2 ? fin("*", "cancelada") : fin(yo === "w" ? "0-1" : "1-0", "rendicion");
        else if (o.que === "cancelar") {
          if (p.n >= 2) throw new Falla2(409, "ya-empezo");
          c = fin("*", "cancelada");
        } else if (o.que === "tablas") c = p.tablas === otro(yo) ? fin("1/2-1/2", "acuerdo") : { tablas: yo };
        else if (o.que === "no-tablas") {
          if (p.tablas !== otro(yo)) return json2(vista(p, s.cuenta));
          c = { tablas: "" };
        } else throw new Falla2(400, "datos-invalidos");
        const r = await cambiar(db, p, c);
        if (r) return json2(vista(r, s.cuenta));
      }
      throw new Falla2(409, "servidor");
    }
  };
}
__name(accionesPartidas, "accionesPartidas");
var import_chess_min;
var MIN;
var HORA;
var DIA;
var VUELTAS_VER;
var PAUSA_VER;
var VUELTAS_AVISOS;
var PAUSA_AVISOS;
var MAX_ACTIVAS;
var MAX_JUGADAS;
var GRACIA;
var TABLAS;
var BORRAR;
var espera;
var clavePos;
var otro;
var turnoDe;
var corre;
var bandera;
var porTiempo;
var init_partidas = __esm({
  "api/_partidas.js"() {
    init_functionsRoutes_0_3267185325075914();
    import_chess_min = __toESM(require_chess_min());
    MIN = 6e4;
    HORA = 60 * MIN;
    DIA = 24 * HORA;
    VUELTAS_VER = 34;
    PAUSA_VER = 680;
    VUELTAS_AVISOS = 15;
    PAUSA_AVISOS = 1550;
    MAX_ACTIVAS = 30;
    MAX_JUGADAS = 600;
    GRACIA = 1200;
    TABLAS = [
      // base = segundos por jugador (0 = sin tiempo); color = el que quiere quien reta (w, b o r al azar)
      `CREATE TABLE IF NOT EXISTS retos (de INTEGER NOT NULL, para INTEGER NOT NULL, de_nombre TEXT NOT NULL, para_nombre TEXT NOT NULL,
    color TEXT NOT NULL, base INTEGER NOT NULL, inc INTEGER NOT NULL, fecha INTEGER NOT NULL, vence INTEGER NOT NULL, PRIMARY KEY (de, para))`,
      "CREATE INDEX IF NOT EXISTS retos_para ON retos (para)",
      // rev sube con cada cambio; reloj_* = ms que quedaban al empezar el turno (desde); relojes = los del que movió, en décimas; pos = para la triple repetición
      `CREATE TABLE IF NOT EXISTS partidas (id TEXT PRIMARY KEY, rev INTEGER NOT NULL, blancas INTEGER NOT NULL, negras INTEGER NOT NULL,
    nombre_b TEXT NOT NULL, nombre_n TEXT NOT NULL, base INTEGER NOT NULL, inc INTEGER NOT NULL, jugadas TEXT NOT NULL, n INTEGER NOT NULL,
    fen TEXT NOT NULL, pos TEXT NOT NULL, relojes TEXT NOT NULL, reloj_b INTEGER NOT NULL, reloj_n INTEGER NOT NULL, desde INTEGER NOT NULL,
    activa INTEGER NOT NULL, res TEXT NOT NULL, motivo TEXT NOT NULL, tablas TEXT NOT NULL, visto_b INTEGER NOT NULL, visto_n INTEGER NOT NULL, creada INTEGER NOT NULL)`,
      "CREATE INDEX IF NOT EXISTS partidas_b ON partidas (blancas)",
      "CREATE INDEX IF NOT EXISTS partidas_n ON partidas (negras)"
    ];
    BORRAR = ["DELETE FROM retos WHERE de = ?1 OR para = ?1", "DELETE FROM partidas WHERE blancas = ?1 OR negras = ?1"];
    espera = /* @__PURE__ */ __name2((ms) => new Promise((r) => setTimeout(r, ms)), "espera");
    clavePos = /* @__PURE__ */ __name2((fen) => fen.split(" ").slice(0, 4).join(" "), "clavePos");
    otro = /* @__PURE__ */ __name2((c) => c === "w" ? "b" : "w", "otro");
    __name2(puedeMatar, "puedeMatar");
    turnoDe = /* @__PURE__ */ __name2((p) => p.n % 2 ? "b" : "w", "turnoDe");
    corre = /* @__PURE__ */ __name2((p) => p.activa && p.base > 0 && p.n >= 2, "corre");
    bandera = /* @__PURE__ */ __name2((p) => corre(p) ? p.desde + (turnoDe(p) === "w" ? p.reloj_b : p.reloj_n) + GRACIA : Infinity, "bandera");
    porTiempo = /* @__PURE__ */ __name2((fen, pierde) => puedeMatar(fen, otro(pierde)) ? { res: pierde === "w" ? "0-1" : "1-0", motivo: "tiempo" } : { res: "1/2-1/2", motivo: "tiempo-tablas" }, "porTiempo");
    __name2(vista, "vista");
    __name2(accionesPartidas, "accionesPartidas");
  }
});
function igual(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
__name(igual, "igual");
function preparar(db) {
  tablas ??= db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS cuentas (id INTEGER PRIMARY KEY AUTOINCREMENT, usuario TEXT NOT NULL UNIQUE, nombre TEXT NOT NULL,
      sal TEXT NOT NULL, clave TEXT NOT NULL, recup TEXT NOT NULL, creada INTEGER NOT NULL)`),
    db.prepare("CREATE TABLE IF NOT EXISTS sesiones (token TEXT PRIMARY KEY, cuenta INTEGER NOT NULL, vence INTEGER NOT NULL)"),
    db.prepare("CREATE INDEX IF NOT EXISTS sesiones_cuenta ON sesiones (cuenta)"),
    db.prepare("CREATE TABLE IF NOT EXISTS progreso (cuenta INTEGER PRIMARY KEY, rev INTEGER NOT NULL, datos TEXT NOT NULL, fecha INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS intentos (quien TEXT PRIMARY KEY, n INTEGER NOT NULL, vence INTEGER NOT NULL)"),
    // Una fila por pareja, con x < y. "pidio" es quien mandó la solicitud; hasta que la otra persona acepta no se ve nada
    db.prepare(`CREATE TABLE IF NOT EXISTS amistades (x INTEGER NOT NULL, y INTEGER NOT NULL, pidio INTEGER NOT NULL,
      aceptada INTEGER NOT NULL, fecha INTEGER NOT NULL, PRIMARY KEY (x, y))`),
    db.prepare("CREATE INDEX IF NOT EXISTS amistades_y ON amistades (y)"),
    // Lo único que ven los amigos: Elo estimado y logros (los calcula el navegador de cada uno)
    db.prepare("CREATE TABLE IF NOT EXISTS fichas (cuenta INTEGER PRIMARY KEY, elo INTEGER, logros TEXT NOT NULL, fecha INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS presencia (cuenta INTEGER PRIMARY KEY, visto INTEGER NOT NULL)"),
    ...TABLAS.map((q) => db.prepare(q))
  ]).catch((e) => {
    tablas = null;
    throw e;
  });
  return tablas;
}
__name(preparar, "preparar");
async function limite(db, quien, max, ventana) {
  const ahora = Date.now();
  const r = await db.prepare(`INSERT INTO intentos (quien, n, vence) VALUES (?1, 1, ?2)
    ON CONFLICT (quien) DO UPDATE SET n = CASE WHEN vence < ?3 THEN 1 ELSE n + 1 END, vence = CASE WHEN vence < ?3 THEN ?2 ELSE vence END
    RETURNING n`).bind(quien, ahora + ventana, ahora).first();
  if (r.n > max) throw new Falla(429, "muchos-intentos");
}
__name(limite, "limite");
function leerUsuario(v) {
  const nombre = String(v ?? "").normalize("NFC").trim();
  if (!/^[\p{L}\p{N}_.-]{3,20}$/u.test(nombre)) throw new Falla(400, "usuario-invalido");
  return { nombre, usuario: nombre.toLowerCase() };
}
__name(leerUsuario, "leerUsuario");
function leerClave(v) {
  if (typeof v !== "string" || !/^[0-9a-f]{64}$/.test(v)) throw new Falla(400, "datos-invalidos");
  return v;
}
__name(leerClave, "leerClave");
async function cuerpo(request) {
  const t = await request.text();
  if (t.length > 2e3) throw new Falla(413, "datos-invalidos");
  try {
    const o = JSON.parse(t);
    if (o && typeof o === "object") return o;
  } catch {
  }
  throw new Falla(400, "datos-invalidos");
}
__name(cuerpo, "cuerpo");
async function abrirSesion(db, cuenta) {
  const token = azar(32), ahora = Date.now();
  await db.batch([
    db.prepare("DELETE FROM sesiones WHERE vence < ?").bind(ahora),
    db.prepare("DELETE FROM intentos WHERE vence < ?").bind(ahora),
    db.prepare("INSERT INTO sesiones (token, cuenta, vence) VALUES (?, ?, ?)").bind(await sha(token), cuenta, ahora + DIAS_SESION * DIA2)
  ]);
  return token;
}
__name(abrirSesion, "abrirSesion");
async function sesion(db, request, env = {}) {
  const m = /^Bearer ([0-9a-f]{64})$/.exec(request.headers.get("Authorization") || "");
  const token = m && await sha(m[1]);
  const s = token && await db.prepare(`SELECT s.cuenta, s.vence, c.usuario FROM sesiones s JOIN cuentas c ON c.id = s.cuenta
    WHERE s.token = ? AND s.vence > ?`).bind(token, Date.now()).first();
  if (!s) throw new Falla(401, "sin-sesion");
  if (s.vence < Date.now() + (DIAS_SESION - 7) * DIA2)
    await db.prepare("UPDATE sesiones SET vence = ? WHERE token = ?").bind(Date.now() + DIAS_SESION * DIA2, token).run();
  const jefe = String(env.DUENO || "").normalize("NFC").trim().toLowerCase();
  return { cuenta: s.cuenta, token, dueno: jefe !== "" && s.usuario === jefe };
}
__name(sesion, "sesion");
async function comprobar(db, ip, usuario, valor, campo) {
  await limite(db, `u:${campo}:${usuario}:${ip}`, 10, 15 * MIN2);
  await limite(db, `t:${campo}:${usuario}`, 100, 15 * MIN2);
  await limite(db, `i:${ip}`, 60, 15 * MIN2);
  const c = await db.prepare("SELECT id, nombre, sal, clave, recup FROM cuentas WHERE usuario = ?").bind(usuario).first();
  const h = await sha((c ? c.sal : "x") + valor);
  if (!c || !igual(h, c[campo])) throw new Falla(401, campo === "recup" ? "codigo-incorrecto" : "clave-incorrecta");
  return c;
}
__name(comprobar, "comprobar");
async function sonAmigos(db, a, b) {
  return !!await db.prepare("SELECT 1 AS si FROM amistades WHERE x = ? AND y = ? AND aceptada = 1").bind(...pareja(a, b)).first();
}
__name(sonAmigos, "sonAmigos");
async function marcarVisto(db, cuenta) {
  const ahora = Date.now();
  await db.prepare(`INSERT INTO presencia (cuenta, visto) VALUES (?1, ?2)
    ON CONFLICT (cuenta) DO UPDATE SET visto = ?2 WHERE visto < ?3`).bind(cuenta, ahora, ahora - MIN2).run();
}
__name(marcarVisto, "marcarVisto");
async function buscarOtro(db, request, yo) {
  const { usuario } = leerUsuario((await cuerpo(request)).usuario);
  const c = await db.prepare("SELECT id, nombre FROM cuentas WHERE usuario = ?").bind(usuario).first();
  if (!c) throw new Falla(404, "usuario-no-existe");
  if (c.id === yo) throw new Falla(400, "eres-tu");
  return c;
}
__name(buscarOtro, "buscarOtro");
async function onRequest({ request, env, params }) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method === "GET" && params.accion === "estado") {
    try {
      await preparar(env.DB);
      return json({ cuentas: "activadas" });
    } catch {
      return json({ cuentas: env.DB ? "error" : "sin-configurar" }, 503);
    }
  }
  const f = Object.hasOwn(ACCIONES, params.accion) ? ACCIONES[params.accion] : null;
  if (!f) return json({ error: "no-existe" }, 404);
  if (request.method !== "POST") return json({ error: "usa-post" }, 405);
  if (!env.DB) return json({ error: "sin-configurar" }, 503);
  try {
    await preparar(env.DB);
    return await f({ db: env.DB, env, request, url: new URL(request.url), ip: request.headers.get("CF-Connecting-IP") || "local" });
  } catch (e) {
    if (e instanceof Falla) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: "servidor" }, 500);
  }
}
__name(onRequest, "onRequest");
var MAX_DATOS;
var MAX_CUENTAS;
var DIAS_SESION;
var MAX_AMIGOS;
var MIN2;
var DIA2;
var EN_LINEA;
var CORS;
var json;
var Falla;
var hex;
var azar;
var sha;
var tablas;
var pareja;
var ACCIONES;
var init_accion = __esm({
  "api/[accion].js"() {
    init_functionsRoutes_0_3267185325075914();
    init_partidas();
    MAX_DATOS = 19e5;
    MAX_CUENTAS = 500;
    DIAS_SESION = 180;
    MAX_AMIGOS = 100;
    MIN2 = 6e4;
    DIA2 = 864e5;
    EN_LINEA = 3 * MIN2;
    CORS = {
      "Access-Control-Allow-Origin": "*",
      // sin cookies: cada petición lleva su propio token
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Max-Age": "86400"
    };
    json = /* @__PURE__ */ __name2((o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } }), "json");
    Falla = class extends Error {
      static {
        __name(this, "Falla");
      }
      static {
        __name2(this, "Falla");
      }
      constructor(status, error) {
        super(error);
        this.status = status;
      }
    };
    hex = /* @__PURE__ */ __name2((b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""), "hex");
    azar = /* @__PURE__ */ __name2((n) => hex(crypto.getRandomValues(new Uint8Array(n))), "azar");
    sha = /* @__PURE__ */ __name2(async (t) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))), "sha");
    __name2(igual, "igual");
    tablas = null;
    __name2(preparar, "preparar");
    __name2(limite, "limite");
    __name2(leerUsuario, "leerUsuario");
    __name2(leerClave, "leerClave");
    __name2(cuerpo, "cuerpo");
    __name2(abrirSesion, "abrirSesion");
    __name2(sesion, "sesion");
    __name2(comprobar, "comprobar");
    pareja = /* @__PURE__ */ __name2((a, b) => a < b ? [a, b] : [b, a], "pareja");
    __name2(sonAmigos, "sonAmigos");
    __name2(marcarVisto, "marcarVisto");
    __name2(buscarOtro, "buscarOtro");
    ACCIONES = {
      async crear({ db, request, ip }) {
        const o = await cuerpo(request), { nombre, usuario } = leerUsuario(o.usuario), clave = leerClave(o.clave), recup = leerClave(o.recup);
        await limite(db, `c:${ip}`, 10, DIA2);
        const { n } = await db.prepare("SELECT COUNT(*) AS n FROM cuentas").first();
        if (n >= MAX_CUENTAS) throw new Falla(403, "cupo-lleno");
        const sal = azar(16);
        const r = await db.prepare(`INSERT INTO cuentas (usuario, nombre, sal, clave, recup, creada) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT (usuario) DO NOTHING RETURNING id`).bind(usuario, nombre, sal, await sha(sal + clave), await sha(sal + recup), Date.now()).first();
        if (!r) throw new Falla(409, "usuario-ocupado");
        return json({ nombre, token: await abrirSesion(db, r.id) });
      },
      async entrar({ db, request, ip }) {
        const o = await cuerpo(request), { usuario } = leerUsuario(o.usuario);
        const c = await comprobar(db, ip, usuario, leerClave(o.clave), "clave");
        return json({ nombre: c.nombre, token: await abrirSesion(db, c.id) });
      },
      // Olvidó la contraseña: con el código pone una nueva, recibe otro código y se cierran las demás sesiones
      async recuperar({ db, request, ip }) {
        const o = await cuerpo(request), { usuario } = leerUsuario(o.usuario), clave = leerClave(o.clave), nuevo = leerClave(o.recupNuevo);
        const c = await comprobar(db, ip, usuario, leerClave(o.recup), "recup");
        const sal = azar(16);
        await db.batch([
          db.prepare("UPDATE cuentas SET sal = ?, clave = ?, recup = ? WHERE id = ?").bind(sal, await sha(sal + clave), await sha(sal + nuevo), c.id),
          db.prepare("DELETE FROM sesiones WHERE cuenta = ?").bind(c.id)
        ]);
        return json({ nombre: c.nombre, token: await abrirSesion(db, c.id) });
      },
      async salir({ db, request }) {
        const s = await sesion(db, request);
        await db.prepare("DELETE FROM sesiones WHERE token = ?").bind(s.token).run();
        return json({ ok: true });
      },
      // Borra la cuenta y todo su progreso del servidor (pide la contraseña otra vez)
      async borrar({ db, request, ip }) {
        const s = await sesion(db, request), o = await cuerpo(request), { usuario } = leerUsuario(o.usuario);
        const c = await comprobar(db, ip, usuario, leerClave(o.clave), "clave");
        if (c.id !== s.cuenta) throw new Falla(403, "datos-invalidos");
        await db.batch([
          ...BORRAR,
          "DELETE FROM amistades WHERE x = ?1 OR y = ?1",
          "DELETE FROM fichas WHERE cuenta = ?",
          "DELETE FROM presencia WHERE cuenta = ?",
          "DELETE FROM progreso WHERE cuenta = ?",
          "DELETE FROM sesiones WHERE cuenta = ?",
          "DELETE FROM cuentas WHERE id = ?"
        ].map((q) => db.prepare(q).bind(c.id)));
        return json({ ok: true });
      },
      // Solo el dueño: pone un código de recuperación nuevo a quien olvidó su contraseña. Pide otra vez la clave del dueño.
      // No cambia la contraseña ni cierra sesiones: eso pasa cuando la persona usa el código.
      async codigo({ db, request, ip, env }) {
        const s = await sesion(db, request, env);
        if (!s.dueno) throw new Falla(403, "no-eres-dueno");
        const o = await cuerpo(request), recup = leerClave(o.recup), amigo = leerUsuario(o.amigo).usuario;
        const yo = await comprobar(db, ip, leerUsuario(o.usuario).usuario, leerClave(o.clave), "clave");
        if (yo.id !== s.cuenta) throw new Falla(403, "no-eres-dueno");
        const c = await db.prepare("SELECT id, nombre, sal FROM cuentas WHERE usuario = ?").bind(amigo).first();
        if (!c) throw new Falla(404, "usuario-no-existe");
        const r = await db.prepare("UPDATE cuentas SET recup = ? WHERE id = ? AND sal = ? RETURNING id").bind(await sha(c.sal + recup), c.id, c.sal).first();
        if (!r) throw new Falla(409, "servidor");
        return json({ nombre: c.nombre });
      },
      // Devuelve el progreso, o solo {rev} si el equipo ya tiene esa versión
      async leer({ db, request, url, env }) {
        const s = await sesion(db, request, env), tengo = Number(url.searchParams.get("rev")) || 0;
        const p = await db.prepare("SELECT rev, CASE WHEN rev = ?2 THEN NULL ELSE datos END AS datos FROM progreso WHERE cuenta = ?1").bind(s.cuenta, tengo).first();
        return json({ rev: p ? p.rev : 0, datos: p ? p.datos : null, ...s.dueno && { dueno: true } });
      },
      // Guarda solo si nadie guardó antes desde otro equipo; si no, 409 y el navegador junta los dos y reintenta
      async guardar({ db, request, url }) {
        if (Number(request.headers.get("Content-Length")) > MAX_DATOS) throw new Falla(413, "muy-grande");
        const s = await sesion(db, request), base = Number(url.searchParams.get("rev")) || 0;
        const datos = await request.text();
        if (!datos || datos.length > MAX_DATOS) throw new Falla(413, "muy-grande");
        await limite(db, `g:${s.cuenta}`, 300, 60 * MIN2);
        const r = base === 0 ? await db.prepare("INSERT INTO progreso (cuenta, rev, datos, fecha) VALUES (?, 1, ?, ?) ON CONFLICT (cuenta) DO NOTHING RETURNING rev").bind(s.cuenta, datos, Date.now()).first() : await db.prepare("UPDATE progreso SET rev = rev + 1, datos = ?, fecha = ? WHERE cuenta = ? AND rev = ? RETURNING rev").bind(datos, Date.now(), s.cuenta, base).first();
        if (!r) throw new Falla(409, "hay-cambios");
        return json({ rev: r.rev });
      },
      // Mis amigos y solicitudes. Si llega mi ficha {elo, logros}, la guarda (solo si cambió)
      async amigos({ db, request }) {
        const s = await sesion(db, request), { ficha: f } = await cuerpo(request), ahora = Date.now();
        await marcarVisto(db, s.cuenta);
        if (f && typeof f === "object") {
          const elo = Number.isInteger(f.elo) && f.elo >= 100 && f.elo <= 3200 ? f.elo : null;
          const logros = Array.isArray(f.logros) ? [...new Set(f.logros.filter((x) => typeof x === "string" && /^\w{1,12}$/.test(x)))].sort().slice(0, 200) : [];
          await db.prepare(`INSERT INTO fichas (cuenta, elo, logros, fecha) VALUES (?, ?, ?, ?)
        ON CONFLICT (cuenta) DO UPDATE SET elo = excluded.elo, logros = excluded.logros, fecha = excluded.fecha
        WHERE elo IS NOT excluded.elo OR logros IS NOT excluded.logros`).bind(s.cuenta, elo, JSON.stringify(logros), ahora).run();
        }
        const { results } = await db.prepare(`SELECT c.nombre, a.aceptada, a.pidio = ?1 AS mia, f.elo, f.logros, p.visto
      FROM (SELECT y AS otro, pidio, aceptada FROM amistades WHERE x = ?1 UNION ALL SELECT x, pidio, aceptada FROM amistades WHERE y = ?1) a
      JOIN cuentas c ON c.id = a.otro LEFT JOIN fichas f ON f.cuenta = a.otro LEFT JOIN presencia p ON p.cuenta = a.otro
      ORDER BY c.usuario`).bind(s.cuenta).all();
        const sin = /* @__PURE__ */ __name2((mia) => results.filter((r) => !r.aceptada && !!r.mia === mia).map((r) => r.nombre), "sin");
        return json({
          amigos: results.filter((r) => r.aceptada).map((r) => ({
            nombre: r.nombre,
            elo: r.elo,
            logros: r.logros ? JSON.parse(r.logros) : [],
            enLinea: !!r.visto && r.visto > ahora - EN_LINEA,
            visto: r.visto
          })),
          recibidas: sin(false),
          enviadas: sin(true)
        });
      },
      // Manda una solicitud. Si la otra persona ya me había mandado una, quedamos como amigos de una vez
      async "amigo-pedir"({ db, request }) {
        const s = await sesion(db, request);
        await limite(db, `a:${s.cuenta}`, 40, 60 * MIN2);
        const c = await buscarOtro(db, request, s.cuenta), par = pareja(s.cuenta, c.id);
        const v = await db.prepare("SELECT pidio, aceptada FROM amistades WHERE x = ? AND y = ?").bind(...par).first();
        if (!v) {
          const { mias, suyas } = await db.prepare(`SELECT (SELECT COUNT(*) FROM amistades WHERE x = ?1 OR y = ?1) AS mias,
        (SELECT COUNT(*) FROM amistades WHERE x = ?2 OR y = ?2) AS suyas`).bind(s.cuenta, c.id).first();
          if (mias >= MAX_AMIGOS || suyas >= MAX_AMIGOS) throw new Falla(403, "lista-llena");
        }
        const r = await db.prepare(`INSERT INTO amistades (x, y, pidio, aceptada, fecha) VALUES (?1, ?2, ?3, 0, ?4)
      ON CONFLICT (x, y) DO UPDATE SET aceptada = CASE WHEN pidio = ?3 THEN aceptada ELSE 1 END
      RETURNING aceptada`).bind(...par, s.cuenta, Date.now()).first();
        return json({ nombre: c.nombre, aceptada: !!r.aceptada, ya: !!(v && v.aceptada) });
      },
      async "amigo-aceptar"({ db, request }) {
        const s = await sesion(db, request), c = await buscarOtro(db, request, s.cuenta);
        const r = await db.prepare("UPDATE amistades SET aceptada = 1 WHERE x = ? AND y = ? AND pidio = ? RETURNING x").bind(...pareja(s.cuenta, c.id), c.id).first();
        if (!r) throw new Falla(404, "sin-solicitud");
        return json({ nombre: c.nombre });
      },
      // Sirve para quitar a un amigo, rechazar una solicitud o cancelar la mía
      async "amigo-quitar"({ db, request }) {
        const s = await sesion(db, request), c = await buscarOtro(db, request, s.cuenta);
        await db.prepare("DELETE FROM amistades WHERE x = ? AND y = ?").bind(...pareja(s.cuenta, c.id)).run();
        return json({ nombre: c.nombre });
      }
    };
    Object.assign(ACCIONES, accionesPartidas({ Falla, json, cuerpo, sesion, limite, leerUsuario, sonAmigos, marcarVisto }));
    __name2(onRequest, "onRequest");
  }
});
var routes;
var init_functionsRoutes_0_3267185325075914 = __esm({
  "../.wrangler/tmp/pages-c7uXh4/functionsRoutes-0.3267185325075914.mjs"() {
    init_accion();
    routes = [
      {
        routePath: "/api/:accion",
        mountPath: "/api",
        method: "",
        middlewares: [],
        modules: [onRequest]
      }
    ];
  }
});
init_functionsRoutes_0_3267185325075914();
init_functionsRoutes_0_3267185325075914();
init_functionsRoutes_0_3267185325075914();
init_functionsRoutes_0_3267185325075914();
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count--;
          if (count === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
__name2(lexer, "lexer");
function parse(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name2(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name2(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name2(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name2(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name2(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse, "parse");
__name2(parse, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
__name2(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name2(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
__name2(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
__name2(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
__name2(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
__name2(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
__name2(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
__name2(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
__name2(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");
__name2(pathToRegexp, "pathToRegexp");
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function getOriginalPathPrefix(requestPath, normalizedPrefix) {
  let end = 0;
  for (let index = 0; index < normalizedPrefix.length; index++) {
    end++;
    if (normalizedPrefix[index] === "/") {
      while (requestPath[end] === "/") {
        end++;
      }
    }
  }
  return requestPath.slice(0, end);
}
__name(getOriginalPathPrefix, "getOriginalPathPrefix");
__name2(getOriginalPathPrefix, "getOriginalPathPrefix");
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  const normalizedRequestPath = requestPath.replace(/\/+/g, "/");
  for (const route of [...routes].reverse()) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath) || routeMatcher(normalizedRequestPath);
    const originalMountMatch = mountMatcher(requestPath);
    const mountMatchResult = originalMountMatch || mountMatcher(normalizedRequestPath);
    if (matchResult && mountMatchResult) {
      const path = originalMountMatch ? originalMountMatch.path : getOriginalPathPrefix(requestPath, mountMatchResult.path);
      for (const handler of route.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path
        };
      }
    }
  }
  for (const route of routes) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route.modules.length) {
      for (const handler of route.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
__name2(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name2(async (input, init) => {
      if (input !== void 0) {
        let url = input;
        if (typeof input === "string") {
          url = new URL(input, request.url).toString();
        }
        request = new Request(url, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path } = result.value;
        const context = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: /* @__PURE__ */ __name2(() => {
            isFailOpen = true;
          }, "passThroughOnException")
        };
        const response = await handler(context);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error) {
      if (isFailOpen) {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name2((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");
init_functionsRoutes_0_3267185325075914();
var drainBody = /* @__PURE__ */ __name2(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;
init_functionsRoutes_0_3267185325075914();
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
__name2(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name2(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = pages_template_worker_default;
init_functionsRoutes_0_3267185325075914();
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
__name2(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
__name2(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");
__name2(__facade_invoke__, "__facade_invoke__");
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  static {
    __name(this, "___Facade_ScheduledController__");
  }
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name2(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name2(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name2(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
__name2(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name2((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name2((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
__name2(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;

// ../../../tmp/wr/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody2 = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default2 = drainBody2;

// ../../../tmp/wr/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError2(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError2(e.cause)
  };
}
__name(reduceError2, "reduceError");
var jsonError2 = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError2(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default2 = jsonError2;

// .wrangler/tmp/bundle-RmBeN6/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__2 = [
  middleware_ensure_req_body_drained_default2,
  middleware_miniflare3_json_error_default2
];
var middleware_insertion_facade_default2 = middleware_loader_entry_default;

// ../../../tmp/wr/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__2 = [];
function __facade_register__2(...args) {
  __facade_middleware__2.push(...args.flat());
}
__name(__facade_register__2, "__facade_register__");
function __facade_invokeChain__2(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__2(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__2, "__facade_invokeChain__");
function __facade_invoke__2(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__2(request, env, ctx, dispatch, [
    ...__facade_middleware__2,
    finalMiddleware
  ]);
}
__name(__facade_invoke__2, "__facade_invoke__");

// .wrangler/tmp/bundle-RmBeN6/middleware-loader.entry.ts
var __Facade_ScheduledController__2 = class ___Facade_ScheduledController__2 {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__2)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler2(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__2(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__2(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler2, "wrapExportedHandler");
function wrapWorkerEntrypoint2(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__2(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__2(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint2, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY2;
if (typeof middleware_insertion_facade_default2 === "object") {
  WRAPPED_ENTRY2 = wrapExportedHandler2(middleware_insertion_facade_default2);
} else if (typeof middleware_insertion_facade_default2 === "function") {
  WRAPPED_ENTRY2 = wrapWorkerEntrypoint2(middleware_insertion_facade_default2);
}
var middleware_loader_entry_default2 = WRAPPED_ENTRY2;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__2 as __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default2 as default
};
/* @license
 * Copyright (c) 2018, Jeff Hlywa (jhlywa@gmail.com)
 * Released under the BSD license
 * https://github.com/jhlywa/chess.js/blob/master/LICENSE
 */
//# sourceMappingURL=functionsWorker-0.3176593275737418.js.map
