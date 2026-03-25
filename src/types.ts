export interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

export interface Color {
	r: number;
	g: number;
	b: number;
	a: number;
}

export interface FigmaNode {
	id: string;
	name: string;
	type: string;
	absoluteBoundingBox: Box;
	fills: any[];
	style?: {
		fontFamily?: string;
		fontWeight?: number;
		fontSize?: number;
		lineHeightPx?: number;
		textAlignHorizontal?: string;
		textAlignVertical?: string;
		letterSpacing?: number;
	};
	children?: FigmaNode[];
}

export interface WebNode {
	id?: string;
	testId?: string;
	tagName: string;
	boundingBox: Box;
	computedStyle: {
		color: string;
		backgroundColor: string;
		fontFamily: string;
		fontSize: string;
		fontWeight: string;
		lineHeight: string;
		borderRadius: string;
		padding: string;
		margin: string;
	};
	text?: string;
	children: WebNode[];
}

export interface DiffResult {
	nodeId: string;
	testId?: string;
	property: string;
	figmaValue: any;
	webValue: any;
	severity: 'Low' | 'Medium' | 'High';
}

export interface DiffContext {
	scaleFactor: number;
	parentFrame?: FigmaNode | null | undefined;
	webViewportWidth?: number;
	checks?: OrchestratorConfig['checks'];
}

export interface AIAnalysisRequest {
	figmaNode: any;
	webNode: any;
	diffs: DiffResult[];
	figmaScreenshot?: string;
	webScreenshot?: string;
}

export interface OrchestratorConfig {
	figmaFileKey: string;
	figmaNodeId?: string;
	figmaNodeName?: string;
	webUrl: string;
	webSelector: string;
	checks?: {
		width?: boolean;
		height?: boolean;
		x?: boolean;
		y?: boolean;
	};
}