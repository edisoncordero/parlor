import pool from './games/pool.js';
import basketball from './games/basketball.js';
import bowling from './games/bowling.js';
import imposter from './games/imposter.js';
import escape from './games/escape.js';
import connect4 from './games/connect4.js';
import tictactoe from './games/tictactoe.js';
import hangman from './games/hangman.js';

export const GAMES = { pool, basketball, bowling, imposter, escape, connect4, tictactoe, hangman };

// Display metadata for the home screen and room header.
export const META = {
  pool: { name: '8 Ball', tag: 'Classic pool with spin, guidelines & ball-in-hand', players: '2 players', solo: 'vs Computer', color: '#1f8a4c' },
  basketball: { name: 'Basketball', tag: 'Flick to shoot. 60-second live shoot-out', players: '1–8 players', solo: 'Solo shoot-out', color: '#f07b22' },
  bowling: { name: 'Bowling', tag: 'Aim, swing & curve it into the pocket', players: '1–4 players', solo: 'Solo 10 frames', color: '#4f7cff' },
  imposter: { name: 'Imposter', tag: 'Everyone gets the word… except the imposter', players: '3–20 players', solo: null, color: '#e0324b' },
  escape: { name: 'Escape Room', tag: 'Crime & Horror. Read the clues. Get out alive', players: '1–8 players', solo: 'Play alone', color: '#8a0f0f' },
  connect4: { name: 'Four in a Row', tag: 'Drop discs, connect four', players: '2 players', solo: 'vs Computer', color: '#ffc531' },
  tictactoe: { name: 'Tic Tac Toe', tag: 'The timeless three-in-a-row', players: '2 players', solo: 'vs Computer', color: '#8b5cf6' },
  hangman: { name: 'Hangman', tag: 'Guess the word before the drop', players: '1–12 players', solo: 'Solo puzzle', color: '#14b8a6' },
};
