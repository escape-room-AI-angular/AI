export interface Room {
    name: string;
    hints: string[];
    notes: string[];
    puzzles: string;
    puzzleType: 'switches' | 'code';
    html?: string;
    css?: string;

}

