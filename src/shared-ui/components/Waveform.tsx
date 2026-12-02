import {type MutableRefObject, useEffect, useRef} from "react";
import {cx} from "../internal/cx";
import styles from "./Waveform.module.css";


export type WaveformProps = {
	analyserRef: MutableRefObject<AnalyserNode | null>;
	isRecording: boolean;
	className?: string;
	size?: number;
	barCount?: number;
	innerRadius?: number;
	barWidth?: number;
	maxBarHeight?: number;
	baseBarHeight?: number;
	barColorRgb?: string;
};


export function Waveform({
	analyserRef,
	isRecording,
	className,
	size = 160,
	barCount = 48,
	innerRadius = 46,
	barWidth = 3,
	maxBarHeight = 28,
	baseBarHeight = 2,
	barColorRgb = "167, 139, 250",
}: WaveformProps) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const rafRef = useRef<number>(0);
	const fadeRef = useRef<number>(isRecording ? 1 : 0);

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) {
			return;
		}

		const ctx = canvas.getContext("2d");
		if (!ctx) {
			return;
		}

		const dpr = window.devicePixelRatio || 1;
		canvas.width = size * dpr;
		canvas.height = size * dpr;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

		const dataArray = new Uint8Array(128);
		const center = size / 2;

		const draw = () => {
			ctx.clearRect(0, 0, size, size);

			const targetFade = isRecording && analyserRef.current ? 1 : 0;
			fadeRef.current += (targetFade - fadeRef.current) * 0.08;

			if (fadeRef.current < 0.01) {
				fadeRef.current = 0;
				rafRef.current = requestAnimationFrame(draw);
				return;
			}

			const analyser = analyserRef.current;
			if (analyser) {
				analyser.getByteFrequencyData(dataArray);
			}

			for (let index = 0; index < barCount; index += 1) {
				const angle = (index / barCount) * Math.PI * 2 - Math.PI / 2;
				const binIndex = Math.floor((index / barCount) * (dataArray.length * 0.75)) + 4;
				const value = dataArray[binIndex] || 0;
				const normalized = value / 255;
				const barHeight = baseBarHeight + normalized * maxBarHeight;

				const x1 = center + Math.cos(angle) * innerRadius;
				const y1 = center + Math.sin(angle) * innerRadius;
				const x2 = center + Math.cos(angle) * (innerRadius + barHeight);
				const y2 = center + Math.sin(angle) * (innerRadius + barHeight);

				ctx.strokeStyle = `rgba(${barColorRgb}, ${(0.3 + normalized * 0.7) * fadeRef.current})`;
				ctx.lineWidth = barWidth;
				ctx.lineCap = "round";
				ctx.beginPath();
				ctx.moveTo(x1, y1);
				ctx.lineTo(x2, y2);
				ctx.stroke();
			}

			rafRef.current = requestAnimationFrame(draw);
		};

		rafRef.current = requestAnimationFrame(draw);

		return () => {
			if (rafRef.current) {
				cancelAnimationFrame(rafRef.current);
			}
		};
	}, [analyserRef, barColorRgb, barCount, barWidth, baseBarHeight, innerRadius, isRecording, maxBarHeight, size]);

	return <canvas
		ref={canvasRef}
		className={cx(styles.canvas, className)}
		style={{width: size, height: size}}
	/>;
}
