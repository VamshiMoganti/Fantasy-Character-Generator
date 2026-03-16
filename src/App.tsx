/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { motion, AnimatePresence } from "motion/react";
import { Sword, Wand2, Shield, Scroll, Save, Trash2, RefreshCw, Image as ImageIcon, Sparkles } from "lucide-react";

// Types
interface CharacterStats {
  health: number;
  mana: number;
  strength: number;
  intelligence: number;
  charisma: number;
}

interface Character {
  id: string;
  name: string;
  charClass: string;
  race: string;
  portrait?: string;
  backstory?: string;
  quest?: string;
  stats: CharacterStats;
}

const CLASSES = ['Warrior', 'Mage', 'Rogue', 'Paladin', 'Druid', 'Warlock', 'Ranger', 'Bard'];
const NAMES = ['Alaric', 'Elowen', 'Thorne', 'Lyra', 'Kaelen', 'Seraphina', 'Garrick', 'Isolde', 'Valerius', 'Zephyr'];
const RACES = [
  { name: 'Human', bonus: { health: 5, mana: 5, strength: 2, intelligence: 2, charisma: 2 } },
  { name: 'Elf', bonus: { health: -5, mana: 15, strength: -2, intelligence: 5, charisma: 3 } },
  { name: 'Dwarf', bonus: { health: 15, mana: -5, strength: 5, intelligence: -2, charisma: -2 } },
  { name: 'Orc', bonus: { health: 20, mana: -10, strength: 8, intelligence: -4, charisma: -4 } },
  { name: 'Halfling', bonus: { health: 0, mana: 5, strength: -4, intelligence: 2, charisma: 8 } },
];

export default function App() {
  const [character, setCharacter] = useState<Character | null>(null);
  const [selectedRace, setSelectedRace] = useState(RACES[0].name);
  const [deck, setDeck] = useState<Character[]>([]);
  const [isGeneratingPortrait, setIsGeneratingPortrait] = useState(false);
  const [isGeneratingBackstory, setIsGeneratingBackstory] = useState(false);
  const [isGeneratingQuest, setIsGeneratingQuest] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize AI
  const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

  const generateRandomStats = (raceName: string): CharacterStats => {
    const race = RACES.find(r => r.name === raceName) || RACES[0];
    return {
      health: Math.floor(Math.random() * 50) + 50 + race.bonus.health,
      mana: Math.floor(Math.random() * 50) + 20 + race.bonus.mana,
      strength: Math.floor(Math.random() * 15) + 5 + race.bonus.strength,
      intelligence: Math.floor(Math.random() * 15) + 5 + race.bonus.intelligence,
      charisma: Math.floor(Math.random() * 15) + 5 + race.bonus.charisma,
    };
  };

  const generateNewCharacter = () => {
    const randomName = NAMES[Math.floor(Math.random() * NAMES.length)];
    const randomClass = CLASSES[Math.floor(Math.random() * CLASSES.length)];
    
    const newChar: Character = {
      id: crypto.randomUUID(),
      name: randomName,
      charClass: randomClass,
      race: selectedRace,
      stats: generateRandomStats(selectedRace),
    };
    
    setCharacter(newChar);
    setError(null);
  };

  const generatePortrait = async () => {
    if (!character) return;
    setIsGeneratingPortrait(true);
    setError(null);

    try {
      const model = "gemini-2.5-flash-image";
      const prompt = `A high-quality cartoon/video game style portrait of a fantasy ${character.race} ${character.charClass} named ${character.name}. The character should look heroic and detailed, set against a simple fantasy background.`;
      
      const response = await genAI.models.generateContent({
        model: model,
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          imageConfig: {
            aspectRatio: "1:1",
          }
        }
      });

      let portraitUrl = "";
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          portraitUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }

      if (portraitUrl) {
        setCharacter(prev => prev ? { ...prev, portrait: portraitUrl } : null);
      } else {
        throw new Error("No image data received");
      }
    } catch (err) {
      console.error("Error generating portrait:", err);
      setError("Failed to generate portrait. Please try again.");
    } finally {
      setIsGeneratingPortrait(false);
    }
  };

  const generateBackstory = async () => {
    if (!character) return;
    setIsGeneratingBackstory(true);
    setError(null);

    try {
      const model = "gemini-3-flash-preview";
      const prompt = `Write a unique, one-to-two-sentence origin story for a fantasy ${character.race} ${character.charClass} named ${character.name}. Make it evocative and fitting for a fantasy setting.`;
      
      const response = await genAI.models.generateContent({
        model: model,
        contents: prompt,
      });

      const backstory = response.text;
      if (backstory) {
        setCharacter(prev => prev ? { ...prev, backstory } : null);
      }
    } catch (err) {
      console.error("Error generating backstory:", err);
      setError("Failed to generate backstory.");
    } finally {
      setIsGeneratingBackstory(false);
    }
  };

  const generateQuest = async () => {
    if (!character || !character.backstory) {
      setError("Generate a backstory first to inspire a quest!");
      return;
    }
    setIsGeneratingQuest(true);
    setError(null);

    try {
      const model = "gemini-3-flash-preview";
      const prompt = `Based on this character's backstory: "${character.backstory}", generate a short, one-sentence quest hook for ${character.name} the ${character.race} ${character.charClass}.`;
      
      const response = await genAI.models.generateContent({
        model: model,
        contents: prompt,
      });

      const quest = response.text;
      if (quest) {
        setCharacter(prev => prev ? { ...prev, quest } : null);
      }
    } catch (err) {
      console.error("Error generating quest:", err);
      setError("Failed to generate quest hook.");
    } finally {
      setIsGeneratingQuest(false);
    }
  };

  const saveToDeck = () => {
    if (character) {
      setDeck(prev => [...prev, character]);
      // Reset current character to allow generating a new one
      // setCharacter(null);
    }
  };

  const removeFromDeck = (id: string) => {
    setDeck(prev => prev.filter(c => c.id !== id));
  };

  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col items-center gap-8">
      <header className="text-center space-y-2">
        <h1 className="text-5xl md:text-7xl font-cinzel font-black text-[#d4af37] drop-shadow-[0_4px_4px_rgba(0,0,0,1)] tracking-tighter">
          Alchemist's Workbench
        </h1>
        <p className="text-[#a09070] italic font-medieval text-2xl opacity-80">Forging legends in the shadows...</p>
      </header>

      <main className="w-full max-w-6xl workbench-container rounded-3xl p-8 lg:p-12 grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
        {/* Character Creator Section */}
        <section className="flex flex-col items-center gap-8">
          <div className="w-full max-w-sm space-y-4">
            <div className="flex flex-col gap-2">
              <label className="text-[#a09070] font-medieval text-sm uppercase tracking-widest">Select Race</label>
              <select 
                value={selectedRace}
                onChange={(e) => setSelectedRace(e.target.value)}
                className="w-full bg-[#2c1810] text-[#f4e4bc] border-2 border-[#d4af37]/30 rounded-lg p-3 font-medieval focus:outline-none focus:border-[#d4af37] transition-colors"
              >
                {RACES.map(race => (
                  <option key={race.name} value={race.name}>{race.name}</option>
                ))}
              </select>
            </div>
            
            {!character ? (
              <motion.button
                whileHover={{ scale: 1.05, boxShadow: "0 0 30px rgba(212, 175, 55, 0.3)" }}
                whileTap={{ scale: 0.95 }}
                onClick={generateNewCharacter}
                className="w-full px-12 py-6 bg-[#2c1810] border-4 border-[#d4af37]/40 rounded-xl shadow-2xl flex items-center justify-center gap-4 text-3xl font-medieval text-[#d4af37] hover:bg-[#3d2b1f] transition-all group"
              >
                <Sparkles className="text-[#d4af37] group-hover:rotate-12 transition-transform" size={32} />
                Summon Hero
              </motion.button>
            ) : null}
          </div>

          {character && (
            <div className="w-full flex flex-col items-center gap-8">
              {/* Player Card */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9, rotateY: -10 }}
                animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                className="relative w-full max-w-sm bg-[#f4e4bc] text-[#2c1810] rounded-2xl p-8 border-[16px] border-[#2c1810] shadow-[0_30px_60px_rgba(0,0,0,0.8)] overflow-hidden"
                style={{
                  backgroundImage: "url('https://www.transparenttextures.com/patterns/parchment.png')",
                }}
              >
                {/* Card Header */}
                <div className="border-b-4 border-[#2c1810]/30 pb-4 mb-6 flex justify-between items-end">
                  <div className="flex-1 min-w-0">
                    <h2 className="text-4xl font-cinzel font-black leading-tight character-name-glow truncate">{character.name}</h2>
                    <p className="text-xl font-medieval font-bold text-[#8b4513]">{character.race} {character.charClass}</p>
                  </div>
                  <div className="text-right ml-4">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-60 block">Level</span>
                    <span className="text-3xl font-cinzel font-black">1</span>
                  </div>
                </div>

                {/* Portrait */}
                <div className="aspect-square w-full bg-[#2c1810]/10 rounded-lg border-2 border-[#2c1810]/30 mb-4 overflow-hidden relative group">
                  {character.portrait ? (
                    <img 
                      src={character.portrait} 
                      alt={character.name} 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-[#2c1810]/40 p-4 text-center">
                      <ImageIcon size={48} className="mb-2 opacity-20" />
                      <p className="text-sm font-medieval italic">No portrait summoned yet...</p>
                    </div>
                  )}
                  
                  {isGeneratingPortrait && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                      <RefreshCw className="animate-spin text-[#f4e4bc]" size={40} />
                    </div>
                  )}
                </div>

                {/* Stats Section */}
                <div className="mb-6">
                  <h3 className="text-xs font-bold uppercase tracking-widest opacity-50 mb-2 flex items-center gap-1">
                    <Shield size={12} /> Attributes
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-[#2c1810]/10 p-2 rounded-lg border border-[#2c1810]/20 flex flex-col items-center">
                      <Shield size={16} className="text-red-700 mb-1" />
                      <span className="text-[8px] uppercase font-bold opacity-60">Health</span>
                      <span className="text-lg font-cinzel font-black">{character.stats.health}</span>
                    </div>
                    <div className="bg-[#2c1810]/10 p-2 rounded-lg border border-[#2c1810]/20 flex flex-col items-center">
                      <Wand2 size={16} className="text-blue-700 mb-1" />
                      <span className="text-[8px] uppercase font-bold opacity-60">Mana</span>
                      <span className="text-lg font-cinzel font-black">{character.stats.mana}</span>
                    </div>
                    <div className="bg-[#2c1810]/10 p-2 rounded-lg border border-[#2c1810]/20 flex flex-col items-center">
                      <Sword size={16} className="text-[#2c1810] mb-1" />
                      <span className="text-[8px] uppercase font-bold opacity-60">Str</span>
                      <span className="text-lg font-cinzel font-black">{character.stats.strength}</span>
                    </div>
                    <div className="bg-[#2c1810]/10 p-2 rounded-lg border border-[#2c1810]/20 flex flex-col items-center">
                      <Sparkles size={16} className="text-purple-700 mb-1" />
                      <span className="text-[8px] uppercase font-bold opacity-60">Int</span>
                      <span className="text-lg font-cinzel font-black">{character.stats.intelligence}</span>
                    </div>
                    <div className="bg-[#2c1810]/10 p-2 rounded-lg border border-[#2c1810]/20 flex flex-col items-center">
                      <Sparkles size={16} className="text-pink-700 mb-1" />
                      <span className="text-[8px] uppercase font-bold opacity-60">Cha</span>
                      <span className="text-lg font-cinzel font-black">{character.stats.charisma}</span>
                    </div>
                  </div>
                </div>

                {/* Backstory */}
                <div className="min-h-[60px] mb-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest opacity-50 mb-1 flex items-center gap-1">
                    <Scroll size={12} /> Lore
                  </h3>
                  {isGeneratingBackstory ? (
                    <div className="flex items-center gap-2 text-sm italic opacity-60 animate-pulse">
                      <RefreshCw size={14} className="animate-spin" />
                      Scribing history...
                    </div>
                  ) : (
                    <p className="text-sm italic font-medieval leading-relaxed">
                      {character.backstory || "A blank page in the book of legends..."}
                    </p>
                  )}
                </div>

                {/* Quest Hook */}
                <div className="min-h-[60px] mb-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest opacity-50 mb-1 flex items-center gap-1">
                    <Sword size={12} /> Quest Hook
                  </h3>
                  {isGeneratingQuest ? (
                    <div className="flex items-center gap-2 text-sm italic opacity-60 animate-pulse">
                      <RefreshCw size={14} className="animate-spin" />
                      Seeking destiny...
                    </div>
                  ) : (
                    <p className="text-sm italic font-medieval leading-relaxed text-[#8b4513]">
                      {character.quest || "No quest has called this hero yet..."}
                    </p>
                  )}
                </div>

                {/* Card Footer Decoration */}
                <div className="flex justify-center opacity-20">
                  <div className="h-px w-full bg-gradient-to-r from-transparent via-[#2c1810] to-transparent" />
                </div>
              </motion.div>

              {/* Controls */}
              <div className="grid grid-cols-2 gap-3 w-full max-w-sm">
                <button
                  onClick={generatePortrait}
                  disabled={isGeneratingPortrait}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-[#2c1810] text-[#f4e4bc] rounded border border-[#d4af37]/30 hover:bg-[#3d2b1f] transition-all disabled:opacity-50 font-medieval text-sm"
                >
                  <ImageIcon size={16} />
                  Portrait
                </button>
                <button
                  onClick={generateBackstory}
                  disabled={isGeneratingBackstory}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-[#2c1810] text-[#f4e4bc] rounded border border-[#d4af37]/30 hover:bg-[#3d2b1f] transition-all disabled:opacity-50 font-medieval text-sm"
                >
                  <Scroll size={16} />
                  Backstory
                </button>
                <button
                  onClick={generateQuest}
                  disabled={isGeneratingQuest || !character.backstory}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-[#2c1810] text-[#f4e4bc] rounded border border-[#d4af37]/30 hover:bg-[#3d2b1f] transition-all disabled:opacity-50 font-medieval text-sm"
                >
                  <Sword size={16} />
                  Quest Hook
                </button>
                <button
                  onClick={generateNewCharacter}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-[#3d2b1f] text-[#f4e4bc] rounded border border-[#8b4513] hover:bg-[#4d3b2f] transition-all font-medieval text-sm"
                >
                  <RefreshCw size={16} />
                  New Hero
                </button>
                <button
                  onClick={saveToDeck}
                  className="col-span-2 flex items-center justify-center gap-2 px-4 py-2 bg-[#d4af37] text-[#2c1810] rounded border border-[#2c1810] hover:bg-[#c49f27] transition-all font-bold font-medieval"
                >
                  <Save size={18} />
                  Save to Deck
                </button>
              </div>
              
              {error && (
                <p className="text-red-400 text-sm font-medieval animate-bounce text-center">{error}</p>
              )}
            </div>
          )}
        </section>

        {/* Deck Section */}
        <section className="bg-[#000]/30 backdrop-blur-sm rounded-2xl p-6 border border-white/5 min-h-[400px]">
          <h2 className="text-3xl font-cinzel text-[#d4af37] mb-6 flex items-center gap-3">
            <Save className="opacity-50" /> My Deck
            <span className="text-sm bg-[#d4af37] text-[#2c1810] px-2 py-0.5 rounded-full ml-auto">
              {deck.length}
            </span>
          </h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <AnimatePresence>
              {deck.length === 0 ? (
                <div className="col-span-full flex flex-col items-center justify-center py-20 text-[#a09070]/40 border-2 border-dashed border-white/5 rounded-xl">
                  <Scroll size={48} className="mb-4 opacity-10" />
                  <p className="font-medieval italic">Your deck is empty, traveler.</p>
                </div>
              ) : (
                deck.map((char) => (
                  <motion.div
                    key={char.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="bg-[#f4e4bc] text-[#2c1810] p-3 rounded-lg border-4 border-[#3d2b1f] shadow-lg relative group"
                    style={{ backgroundImage: "url('https://www.transparenttextures.com/patterns/parchment.png')" }}
                  >
                    <button
                      onClick={() => removeFromDeck(char.id)}
                      className="absolute -top-2 -right-2 bg-red-800 text-white p-1 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 size={14} />
                    </button>
                    <div className="flex gap-3">
                      <div className="w-16 h-16 bg-[#2c1810]/10 rounded border border-[#2c1810]/20 overflow-hidden flex-shrink-0">
                        {char.portrait ? (
                          <img src={char.portrait} alt={char.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center opacity-20"><ImageIcon size={20} /></div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-cinzel font-bold text-sm truncate">{char.name}</h4>
                        <p className="text-[10px] font-medieval opacity-70">{char.charClass}</p>
                        <div className="flex gap-2 mt-1 text-[10px] font-bold">
                          <span className="text-red-800">HP {char.stats.health}</span>
                          <span className="text-blue-800">MP {char.stats.mana}</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </section>
      </main>

      <footer className="mt-auto py-8 text-[#a09070]/40 text-sm font-medieval text-center">
        <p>© 2026 Fantasy Character Generator • Scribed in the Halls of AI Studio</p>
      </footer>
    </div>
  );
}
