export interface Room {
    order?: number; // *** נוסף ***
    name: string;
    hints: string[];
    notes: string[];
    puzzles: string;
    puzzleType: 'switches' | 'code';
    html?: string;
    css?: string;

}

