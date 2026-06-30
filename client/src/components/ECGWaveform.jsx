import React, { useRef, useEffect } from 'react';

const ECGWaveform = ({ color = '#2ef2a1', speed = 2.5, amplitude = 50, heartRate = 80 }) => {
    const canvasRef = useRef(null);
    let animationFrameId;

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        const midY = height / 2;

        ctx.fillStyle = '#f8fafc'; // Clear background
        ctx.fillRect(0, 0, width, height);

        let x = 0;
        let phase = 0;
        const gap = 30; // Erase gap ahead of the scanning line

        // PQRST Simulation
        const getECGValue = (t) => {
            const cyclePhase = t % 100;
            let val = (Math.random() * 2 - 1) * 1.5; // Baseline noise

            // Adjusted phase timings to closely mimic realistic ECG
            if (cyclePhase > 10 && cyclePhase <= 20) {
                // P Wave
                val += Math.sin(((cyclePhase - 10) / 10) * Math.PI) * (amplitude * 0.15);
            } else if (cyclePhase > 25 && cyclePhase <= 28) {
                // Q Wave (small dip)
                val -= (amplitude * 0.15);
            } else if (cyclePhase > 28 && cyclePhase <= 31) {
                // R Spike (huge upward)
                val += (amplitude * 0.95);
            } else if (cyclePhase > 31 && cyclePhase <= 35) {
                // S Wave (deep dip)
                val -= (amplitude * 0.35);
            } else if (cyclePhase > 50 && cyclePhase <= 70) {
                // T Wave (broad upward)
                val += Math.sin(((cyclePhase - 50) / 20) * Math.PI) * (amplitude * 0.25);
            }

            return midY - val;
        };

        let lastY = getECGValue(phase);

        const renderLoop = () => {
            // Clear the gap ahead to simulate standard monitor sweep
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(x, 0, gap + speed, height);

            const nextY = getECGValue(phase);

            // Draw ECG line segment
            ctx.beginPath();
            ctx.moveTo(x - speed, lastY);
            ctx.lineTo(x, nextY);
            ctx.strokeStyle = color;
            ctx.lineWidth = 2.5;
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            ctx.shadowBlur = 10;
            ctx.shadowColor = color;
            ctx.stroke();

            // Draw leading dot
            ctx.beginPath();
            ctx.arc(x, nextY, 2, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();

            lastY = nextY;
            x += speed;

            // Tie wave frequency precisely to heart rate
            // Standard cycle = 100 phase units. If HR=60, 1 cycle per sec (60 frames) -> Phase increases by 100/60 per frame
            const phaseIncrement = (100 / 60) * (heartRate / 60);
            phase += phaseIncrement;

            if (x >= width) {
                x = 0;
                lastY = getECGValue(phase);
            }

            animationFrameId = requestAnimationFrame(renderLoop);
        };

        renderLoop();

        return () => {
            cancelAnimationFrame(animationFrameId);
        };
    }, [color, speed, amplitude, heartRate]);

    return (
        <div className="relative w-full h-full bg-slate-50 overflow-hidden rounded-xl border border-slate-200 shadow-[inset_0_2px_10px_rgba(0,0,0,0.02)]">
            {/* Grid Background */}
            <div 
                className="absolute inset-0 opacity-40 pointer-events-none" 
                style={{ 
                    backgroundImage: 'linear-gradient(#cbd5e1 1px, transparent 1px), linear-gradient(90deg, #cbd5e1 1px, transparent 1px)', 
                    backgroundSize: '20px 20px' 
                }}
            />
            <canvas 
                ref={canvasRef} 
                className="w-full h-full block"
                width={800} 
                height={200}
            />
        </div>
    );
};

export default ECGWaveform;
