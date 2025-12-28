
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { AppState, AppStep, MainNav, StudentInput, EnergyLevel, Guide, MentorResponse, Moment } from './types';
import { generateMentorResponse } from './services/geminiService';

const GUIDES: Guide[] = [
  { id: 'cat', name: 'Mochi', animal: 'Cat', icon: '🐱', tone: 'Cozy, gentle, and softly purring. Focused on independent rest.', color: 'bg-orange-50 text-orange-600' },
  { id: 'dog', name: 'Buddy', animal: 'Dog', icon: '🐶', tone: 'Enthusiastic, loyal, and super encouraging. A true cheerleader.', color: 'bg-yellow-50 text-yellow-600' },
  { id: 'penguin', name: 'Pippin', animal: 'Penguin', icon: '🐧', tone: 'Calm, steady, and cool. Loves order and small steps.', color: 'bg-blue-50 text-blue-600' },
  { id: 'dolphin', name: 'Finley', animal: 'Dolphin', icon: '🐬', tone: 'Playful, fluid, and social. Encourages going with the flow.', color: 'bg-cyan-50 text-cyan-600' },
  { id: 'koala', name: 'Koda', animal: 'Koala', icon: '🐨', tone: 'Very relaxed, slow-paced, and cozy. The expert on dozing off.', color: 'bg-slate-100 text-slate-600' },
  { id: 'capy', name: 'Cappy', animal: 'Capybara', icon: '🌿', tone: 'The ultimate chill. Philosophical, grounded, and very peaceful.', color: 'bg-emerald-50 text-emerald-600' },
  { id: 'swan', name: 'Seraphina', animal: 'Swan', icon: '🦢', tone: 'Graceful, poised, and reflective. Focuses on beauty and inner peace.', color: 'bg-rose-50 text-rose-500' },
  { id: 'rabbit', name: 'Hops', animal: 'Rabbit', icon: '🐰', tone: 'Quick-thinking but sensitive. Understands high energy and quiet needs.', color: 'bg-purple-50 text-purple-600' },
];

const App: React.FC = () => {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [state, setState] = useState<AppState>(() => {
    const savedNotes = localStorage.getItem('mindful-notes') || '';
    const savedMoments = JSON.parse(localStorage.getItem('mindful-moments') || '[]');
    const savedBg = localStorage.getItem('mindful-bg') || undefined;
    return {
      currentStep: AppStep.INTRO,
      activeNav: MainNav.MENTOR,
      selectedGuide: null,
      input: {
        mentalState: '',
        description: '',
        fieldOfStudy: '',
        energyLevel: EnergyLevel.MEDIUM,
        taskPreference: ''
      },
      response: null,
      isLoading: false,
      error: null,
      isTaskCompleted: false,
      notes: savedNotes,
      moments: savedMoments,
      backgroundImage: savedBg,
    };
  });

  const notesRef = useRef<HTMLTextAreaElement>(null);

  // Background Image Generation Logic
  useEffect(() => {
    const generateBackground = async () => {
      if (state.backgroundImage) {
        const bgLayer = document.getElementById('bg-layer');
        if (bgLayer) bgLayer.style.backgroundImage = `url(${state.backgroundImage})`;
        return;
      }

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = "Abstract painting of a calm ocean at dawn or dusk with pastel blue, purple, and pink tones, smooth gradients, pearly highlights, dreamy atmosphere, soft water reflections, peaceful mood. Minimalist, soothing background, high resolution, soft focus.";
      
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: {
            parts: [{ text: prompt }]
          },
          config: {
            imageConfig: { aspectRatio: "16:9" }
          }
        });

        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            const base64Data = part.inlineData.data;
            const imageUrl = `data:image/png;base64,${base64Data}`;
            setState(prev => ({ ...prev, backgroundImage: imageUrl }));
            localStorage.setItem('mindful-bg', imageUrl);
            const bgLayer = document.getElementById('bg-layer');
            if (bgLayer) bgLayer.style.backgroundImage = `url(${imageUrl})`;
            break;
          }
        }
      } catch (err) {
        console.error("Failed to generate background image:", err);
      }
    };

    generateBackground();
  }, [state.backgroundImage]);

  useEffect(() => {
    if (isDarkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [isDarkMode]);

  useEffect(() => {
    localStorage.setItem('mindful-notes', state.notes);
  }, [state.notes]);

  useEffect(() => {
    localStorage.setItem('mindful-moments', JSON.stringify(state.moments));
  }, [state.moments]);

  const nextStep = () => {
    const steps = Object.values(AppStep);
    const currentIndex = steps.indexOf(state.currentStep);
    if (currentIndex < steps.length - 1) {
      setState(prev => ({ ...prev, currentStep: steps[currentIndex + 1] }));
    }
  };

  const prevStep = () => {
    const steps = Object.values(AppStep);
    const currentIndex = steps.indexOf(state.currentStep);
    if (currentIndex > 0) {
      setState(prev => ({ ...prev, currentStep: steps[currentIndex - 1] }));
    }
  };

  const submitToGemini = async (isRetry = false) => {
    if (!state.selectedGuide) return;
    setState(prev => ({ ...prev, currentStep: AppStep.LOADING, isLoading: true, error: null, guideFeedback: '' }));
    try {
      const input = isRetry ? { ...state.input, description: (state.input.description || '') + " (The user couldn't do the previous task, give a different small task now)" } : state.input;
      const response = await generateMentorResponse(input, state.selectedGuide);
      setState(prev => ({ ...prev, response, isLoading: false, currentStep: AppStep.RESULT, isTaskCompleted: false }));
    } catch (err: any) {
      setState(prev => ({ ...prev, error: err.message, isLoading: false, currentStep: AppStep.INTRO }));
    }
  };

  const handleTaskComplete = () => {
    if (!state.response || !state.selectedGuide) return;
    const newMoment: Moment = {
      id: Date.now().toString(),
      title: state.response.smallTask.title,
      date: new Date().toLocaleDateString(),
      guideName: state.selectedGuide.name,
      guideIcon: state.selectedGuide.icon
    };
    setState(prev => ({
      ...prev,
      isTaskCompleted: true,
      moments: [newMoment, ...prev.moments],
      guideFeedback: `I'm so proud of you for completing that! You're doing amazing.`
    }));
  };

  const handleGoHome = () => {
    setState(prev => ({
      ...prev,
      currentStep: AppStep.INTRO,
      activeNav: MainNav.MENTOR,
      selectedGuide: null,
      response: null,
      isTaskCompleted: false,
      guideFeedback: ''
    }));
  };

  const renderIntro = () => (
    <div className="glass-panel p-10 md:p-16 rounded-[3rem] text-center space-y-10 step-transition">
      <div className="relative inline-block">
        <div className="absolute inset-0 bg-dusk-lavender rounded-full blur-3xl opacity-30 animate-pulse"></div>
        <div className="w-28 h-28 bg-white dark:bg-night-surface rounded-full mx-auto flex items-center justify-center shadow-xl relative">
          <i className="fas fa-feather-pointed text-4xl text-dusk-500"></i>
        </div>
      </div>
      <div className="space-y-4">
        <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">Mindful Mentor</h1>
        <p className="text-lg md:text-xl text-slate-700 dark:text-slate-300 max-w-lg mx-auto leading-relaxed font-medium">
          Welcome to your quiet evening sky. A pressure-free space for recovery, reflection, and small steps.
        </p>
      </div>
      <button 
        onClick={nextStep}
        className="px-12 py-5 bg-dusk-500 hover:bg-dusk-600 text-white font-bold rounded-2xl shadow-xl shadow-dusk-200 dark:shadow-none transition-all transform hover:scale-105 active:scale-95"
      >
        Let's Begin
      </button>
    </div>
  );

  const renderGuideSelect = () => (
    <div className="space-y-8 step-transition">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Who will guide you today?</h2>
        <p className="text-slate-700 dark:text-slate-400 mt-2 font-medium">Pick a companion for your journey.</p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {GUIDES.map(guide => (
          <button
            key={guide.id}
            onClick={() => { setState(prev => ({ ...prev, selectedGuide: guide })); nextStep(); }}
            className={`p-6 rounded-3xl transition-all border-2 flex flex-col items-center gap-3 hover-lift ${
              state.selectedGuide?.id === guide.id 
                ? 'border-dusk-500 bg-white dark:bg-night-surface shadow-inner' 
                : 'border-transparent bg-white/40 dark:bg-slate-800/40'
            }`}
          >
            <span className="text-5xl">{guide.icon}</span>
            <div className="text-center">
              <p className="font-bold text-slate-900 dark:text-white">{guide.name}</p>
              <p className="text-[10px] uppercase tracking-widest text-slate-700 dark:text-slate-500 font-black">{guide.animal}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );

  const renderCardContainer = (title: string, subtitle: string, children: React.ReactNode) => (
    <div className="space-y-8 step-transition">
      <div className="flex items-center gap-4">
        <button onClick={prevStep} className="w-12 h-12 rounded-full flex items-center justify-center text-slate-700 dark:text-slate-400 hover:text-dusk-500 hover:bg-dusk-50 transition-all">
          <i className="fas fa-chevron-left"></i>
        </button>
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h2>
          <p className="text-slate-700 dark:text-slate-400 text-sm font-medium">{subtitle}</p>
        </div>
      </div>
      <div className="bg-white/50 dark:bg-slate-800/40 p-8 rounded-3xl border border-white/60 dark:border-white/10">
        {children}
      </div>
    </div>
  );

  const renderMentorContent = () => {
    switch(state.currentStep) {
      case AppStep.INTRO: return renderIntro();
      case AppStep.GUIDE_SELECT: return renderGuideSelect();
      case AppStep.FEELING: return renderCardContainer("How are you feeling?", "Choose the mood that resonates most.", (
        <div className="grid grid-cols-2 gap-4">
          {['Burned out', 'Stressed', 'Anxious', 'Overwhelmed', 'Tired'].map(mood => (
            <button key={mood} onClick={() => { setState(p=>({...p, input:{...p.input, mentalState:mood}})); nextStep(); }} className="px-6 py-4 rounded-2xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-left font-bold shadow-sm hover-lift border-2 border-transparent hover:border-dusk-200">
              {mood}
            </button>
          ))}
          <input type="text" placeholder="Other feeling..." className="col-span-2 px-6 py-4 rounded-2xl bg-white dark:bg-slate-800 outline-none shadow-sm text-slate-900 dark:text-white border-2 border-transparent focus:border-dusk-400 font-bold" onKeyDown={(e)=>{if(e.key==='Enter') { setState(p=>({...p, input:{...p.input, mentalState: (e.target as any).value}})); nextStep(); }}} />
        </div>
      ));
      case AppStep.DESCRIPTION: return renderCardContainer("What's on your heart?", "Share as much or as little as you want.", (
        <div className="space-y-4">
          <textarea placeholder="Tell your mentor about your day..." className="w-full h-40 px-6 py-5 rounded-3xl bg-white dark:bg-slate-800 outline-none shadow-sm text-slate-900 dark:text-white border-2 border-transparent focus:border-dusk-400 resize-none font-medium" value={state.input.description} onChange={(e)=>setState(p=>({...p, input:{...p.input, description:e.target.value}}))} />
          <button onClick={nextStep} className="w-full py-5 bg-dusk-500 text-white rounded-2xl font-bold shadow-lg hover:bg-dusk-600 transition-all">
            {state.input.description ? "Continue" : "Skip"}
          </button>
        </div>
      ));
      case AppStep.FIELD: return renderCardContainer("Your study field?", "This helps your guide offer context.", (
        <div className="grid grid-cols-2 gap-4">
          {['Computer Science', 'Arts & Design', 'Life Sciences', 'Law & Ethics', 'Business', 'Math'].map(f => (
            <button key={f} onClick={() => { setState(p=>({...p, input:{...p.input, fieldOfStudy:f}})); nextStep(); }} className="px-6 py-4 rounded-2xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-left font-bold shadow-sm hover-lift border-2 border-transparent hover:border-dusk-200">
              {f}
            </button>
          ))}
          <input type="text" placeholder="Other study..." className="col-span-2 px-6 py-4 rounded-2xl bg-white dark:bg-slate-800 outline-none shadow-sm text-slate-900 dark:text-white border-2 border-transparent focus:border-dusk-400 font-bold" onKeyDown={(e)=>{if(e.key==='Enter') { setState(p=>({...p, input:{...p.input, fieldOfStudy: (e.target as any).value}})); nextStep(); }}} />
        </div>
      ));
      case AppStep.ENERGY: return renderCardContainer("Current energy?", "Be gentle with your assessment.", (
        <div className="grid grid-cols-3 gap-4">
          {[
            { v: EnergyLevel.LOW, i: '🌑', l: 'Low' },
            { v: EnergyLevel.MEDIUM, i: '🌓', l: 'Medium' },
            { v: EnergyLevel.HIGH, i: '🌕', l: 'High' }
          ].map(e => (
            <button key={e.v} onClick={() => { setState(p=>({...p, input:{...p.input, energyLevel:e.v}})); nextStep(); }} className="flex flex-col items-center gap-3 p-6 rounded-3xl bg-white dark:bg-slate-800 hover-lift shadow-sm">
              <span className="text-5xl">{e.i}</span>
              <span className="font-bold text-slate-900 dark:text-white">{e.l}</span>
            </button>
          ))}
        </div>
      ));
      case AppStep.PREFERENCE: return renderCardContainer("Task Preference?", "Optional step.", (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {['Creative', 'Movement', 'Reflection', 'Focus'].map(p => (
              <button key={p} onClick={() => { setState(p_=>({...p_, input:{...p_.input, taskPreference:p}})); submitToGemini(); }} className="px-6 py-4 rounded-2xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-left font-bold shadow-sm hover-lift border-2 border-transparent hover:border-dusk-200">
                {p}
              </button>
            ))}
          </div>
          <button onClick={() => submitToGemini()} className="w-full py-5 border-2 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-400 rounded-2xl font-bold hover:bg-white dark:hover:bg-slate-800 transition-all">
            Skip
          </button>
        </div>
      ));
      case AppStep.LOADING: return (
        <div className="py-20 text-center space-y-8 step-transition">
          <div className="w-32 h-32 mx-auto relative">
            <div className="absolute inset-0 bg-dusk-200 rounded-full animate-ping opacity-20"></div>
            <div className="w-full h-full bg-dusk-500 rounded-full flex items-center justify-center text-5xl text-white shadow-xl">
              {state.selectedGuide?.icon}
            </div>
          </div>
          <div className="space-y-2">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Thinking softly...</h2>
            <p className="text-slate-700 dark:text-slate-400 italic font-medium">"{state.selectedGuide?.name} is gathering thoughts for you."</p>
          </div>
        </div>
      );
      case AppStep.RESULT: return state.response && state.selectedGuide && (
        <div className="space-y-10 step-transition pb-20">
          <div className="bg-white/60 dark:bg-night-surface p-6 rounded-3xl border border-white dark:border-white/5 flex gap-5 items-start">
            <span className="text-5xl shrink-0">{state.selectedGuide.icon}</span>
            <div>
              <p className="text-xs font-black text-dusk-500 uppercase tracking-widest mb-1">{state.selectedGuide.name} says</p>
              <p className="text-slate-900 dark:text-slate-200 text-lg italic font-medium leading-relaxed">"{state.response.validation}"</p>
            </div>
          </div>

          <section className="bg-white/80 dark:bg-slate-800/80 p-8 rounded-3xl shadow-xl border-l-8 border-dusk-purple">
            <h4 className="text-xs font-black text-dusk-purple uppercase tracking-widest mb-2">Your Task</h4>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">{state.response.smallTask.title}</h3>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-lg mb-8 font-medium">{state.response.smallTask.action}</p>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <button 
                onClick={handleTaskComplete}
                className="flex-1 py-5 bg-dusk-500 hover:bg-dusk-600 text-white font-bold rounded-2xl shadow-lg transition-all active:scale-95"
              >
                I did this
              </button>
              <button 
                onClick={() => submitToGemini(true)}
                className="flex-1 py-5 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-2xl transition-all"
              >
                Give me a different task
              </button>
            </div>
          </section>

          {state.guideFeedback && (
            <div className="text-center p-4 bg-emerald-100 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-300 rounded-2xl font-bold animate-fadeIn border border-emerald-200 dark:border-emerald-800">
               {state.selectedGuide.icon} {state.guideFeedback}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white/60 dark:bg-indigo-900/20 p-6 rounded-3xl border border-white">
              <h4 className="text-xs font-black text-dusk-600 dark:text-dusk-400 uppercase tracking-widest mb-2">Growth Insight</h4>
              <p className="text-slate-800 dark:text-slate-200 italic leading-relaxed font-medium">{state.response.growthInsight}</p>
            </div>
            <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-2xl">
              <h4 className="text-xs font-black text-indigo-400 uppercase tracking-widest mb-2">Recovery Action</h4>
              <h5 className="font-bold mb-1">{state.response.recoveryAction.title}</h5>
              <p className="text-slate-400 text-sm leading-relaxed">{state.response.recoveryAction.steps}</p>
            </div>
          </div>

          <div className="text-center pt-10">
            <p className="text-slate-900 dark:text-slate-200 font-bold italic mb-6">"{state.response.encouragingNote}"</p>
            <button onClick={() => setState(p=>({...p, currentStep: AppStep.FEELING, response:null}))} className="text-dusk-600 dark:text-dusk-400 font-black hover:underline">Check in again</button>
          </div>
        </div>
      );
      default: return null;
    }
  };

  const renderNotes = () => (
    <div className="step-transition h-full flex flex-col space-y-6 pb-20">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white">Private Notes</h2>
          <p className="text-slate-700 dark:text-slate-400 text-sm font-medium">Your safe space to let it all out.</p>
        </div>
        <div className="text-slate-400 text-xs font-bold uppercase tracking-widest hidden sm:block">Self-Reflect</div>
      </div>
      <div className="flex-1 w-full bg-white/60 dark:bg-slate-800/60 rounded-[2.5rem] shadow-xl border border-white/60 p-1 relative overflow-hidden flex flex-col">
        <textarea 
          ref={notesRef}
          className="flex-1 w-full p-10 notes-textarea outline-none text-lg text-slate-900 dark:text-slate-200 resize-none font-medium leading-loose"
          placeholder="Start writing... everything stays here."
          value={state.notes}
          onChange={(e) => setState(p => ({ ...p, notes: e.target.value }))}
        />
        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
          <i className="fas fa-pen-nib text-9xl text-slate-400"></i>
        </div>
      </div>
    </div>
  );

  const renderMoments = () => (
    <div className="step-transition space-y-8 pb-20">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-black text-slate-900 dark:text-white">Moments</h2>
        <div className="text-slate-400 text-xs font-bold uppercase tracking-widest">Your Gentle Progress</div>
      </div>
      
      {state.selectedGuide && (
        <div className="bg-white/60 dark:bg-slate-800/40 p-6 rounded-3xl flex gap-4 items-center border border-white">
          <span className="text-4xl">{state.selectedGuide.icon}</span>
          <p className="text-slate-900 dark:text-slate-300 italic font-bold">
            "{state.moments.length > 0 ? `${state.selectedGuide.name} is so proud of the moments you've collected.` : `I'm here for whenever you're ready to start.`}"
          </p>
        </div>
      )}

      {state.moments.length === 0 ? (
        <div className="py-20 text-center opacity-40">
          <i className="fas fa-feather text-6xl mb-4 text-slate-600 dark:text-slate-400"></i>
          <p className="text-slate-800 dark:text-slate-300 font-bold">Your journey is just beginning. One moment at a time.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {state.moments.map(m => (
            <div key={m.id} className="bg-white/80 dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-white dark:border-white/5 flex justify-between items-center hover-lift">
              <div className="flex gap-4 items-center">
                <span className="w-10 h-10 bg-dusk-lavender dark:bg-indigo-900/40 rounded-full flex items-center justify-center text-xl">{m.guideIcon}</span>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white">{m.title}</h4>
                  <p className="text-[10px] uppercase font-bold text-slate-700 dark:text-slate-400">{m.date} • with {m.guideName}</p>
                </div>
              </div>
              <i className="fas fa-check-circle text-emerald-500 text-xl"></i>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col items-center">
      {/* Header Desktop / Top Nav */}
      <header className="w-full max-w-4xl px-6 py-6 flex justify-between items-center z-50">
        <div 
          onClick={handleGoHome}
          className="flex items-center gap-2 cursor-pointer group"
        >
          <div className="w-10 h-10 bg-dusk-500 text-white rounded-xl flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
            <i className="fas fa-feather-pointed"></i>
          </div>
          <span className="font-black text-slate-900 dark:text-white tracking-tighter uppercase">MM</span>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8">
          {[
            { id: 'Home', action: handleGoHome, icon: 'fa-house' },
            { id: MainNav.MENTOR, label: 'Mentor', icon: 'fa-brain' },
            { id: MainNav.MOMENTS, label: 'Moments', icon: 'fa-heart' },
            { id: MainNav.NOTES, label: 'Notes', icon: 'fa-pen-nib' }
          ].map((n: any) => (
            <button 
              key={n.id}
              onClick={() => {
                if (n.action) {
                   n.action();
                } else {
                   setState(prev => ({ ...prev, activeNav: n.id as MainNav }));
                }
              }}
              className={`text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all hover:text-dusk-600 ${
                (state.activeNav === n.id && state.currentStep !== AppStep.INTRO) ? 'text-dusk-600 dark:text-dusk-400' : 'text-slate-700 dark:text-slate-400'
              }`}
            >
              <i className={`fas ${n.icon}`}></i>
              <span className="hidden lg:inline font-bold">{ n.label || n.id }</span>
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <button onClick={() => setIsDarkMode(!isDarkMode)} className="w-10 h-10 rounded-full flex items-center justify-center text-slate-800 dark:text-yellow-400 bg-white/40 dark:bg-slate-800/40 border border-white/60 transition-all">
            <i className={`fas ${isDarkMode ? 'fa-sun' : 'fa-moon'}`}></i>
          </button>
        </div>
      </header>

      <div className="w-full max-w-2xl px-4 py-4 relative z-20 flex flex-col flex-1 pb-24 md:pb-4">
        <main className={`flex-1 flex flex-col justify-center ${state.currentStep === AppStep.INTRO ? '' : 'glass-panel rounded-[2.5rem] p-8 md:p-12 shadow-2xl overflow-visible'}`}>
          {state.activeNav === MainNav.MENTOR ? renderMentorContent() : 
           state.activeNav === MainNav.NOTES ? renderNotes() : renderMoments()}
        </main>

        <footer className="mt-8 py-6 opacity-40 text-center text-[10px] font-black uppercase tracking-widest text-slate-800 dark:text-slate-400 flex justify-center gap-8">
          <span className="flex items-center gap-2 font-bold"><i className="fas fa-shield-halved"></i> Private</span>
          <span className="flex items-center gap-2 font-bold"><i className="fas fa-leaf"></i> Gentle</span>
          <span className="flex items-center gap-2 font-bold"><i className="fas fa-hand-holding-heart"></i> Supportive</span>
        </footer>
      </div>

      {/* Mobile Bottom Nav */}
      <div className="md:hidden fixed bottom-0 left-0 w-full glass-panel border-t border-white/20 px-6 py-4 flex justify-between items-center z-[100] rounded-t-3xl shadow-2xl">
          {[
            { id: 'Home', action: handleGoHome, icon: 'fa-house' },
            { id: MainNav.MENTOR, label: 'Mentor', icon: 'fa-brain' },
            { id: MainNav.MOMENTS, label: 'Moments', icon: 'fa-heart' },
            { id: MainNav.NOTES, label: 'Notes', icon: 'fa-pen-nib' }
          ].map((n: any) => (
            <button 
              key={n.id}
              onClick={() => {
                if (n.action) {
                   n.action();
                } else {
                   setState(prev => ({ ...prev, activeNav: n.id as MainNav }));
                }
              }}
              className={`flex flex-col items-center gap-1 transition-all ${
                (state.activeNav === n.id && state.currentStep !== AppStep.INTRO) ? 'text-dusk-600 dark:text-dusk-400' : 'text-slate-700 dark:text-slate-400'
              }`}
            >
              <i className={`fas ${n.icon} text-lg`}></i>
              <span className="text-[10px] font-black uppercase tracking-tighter font-bold">{ n.label || n.id }</span>
            </button>
          ))}
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.5s ease-out forwards;
        }
      `}} />
    </div>
  );
};

export default App;
