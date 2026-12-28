import { computed, inject, Service, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Room } from '../../Models/Room';

const emptyRoom: Room = { name: '', hints: [], notes: [], puzzles: '', puzzleType: 'code' };

@Service()
export class Rooms {
    private http = inject(HttpClient);
    readonly rooms = signal<Room[]>([]);

    loadRooms() {
        this.http.get<Room[]>('http://localhost:3000/api/rooms')
            .subscribe(rooms => this.rooms.set(rooms));
    }
    readonly finished = signal(false);
    readonly roomNumber = signal(1);
    readonly currentRoom = computed(() => this.rooms()[this.roomNumber() - 1] ?? emptyRoom);
    readonly countHint = computed(() => this.currentRoom().hints.length - this.shownHints().length);
    private readonly hintsByRoom = signal<Record<number, string[]>>({});
    readonly shownHints = computed(() => this.hintsByRoom()[this.roomNumber()] ?? []);
    private readonly notesByRoom = signal<Record<number, string[]>>({});
    readonly shownNotes = computed(() => [
        ...(this.notesByRoom()[this.roomNumber()] ?? [])
    ]);


    // *** נוסף: באילו חדרים כבר האירו חפץ ***
    readonly spotlightRooms = new Set<number>();

    hints() {
        const shown = this.shownHints();
        const next = this.currentRoom().hints[shown.length];
        if (this.countHint() <= 0 || !next)
            return;
        this.hintsByRoom.update(h => ({ ...h, [this.roomNumber()]: [...shown, next] }));
    }


    // *** נוסף: שולח את הניחוש לשרת, והשרת בודק אותו ***
    checkAnswer(guess: string) {
        return this.http.post<{ correct: boolean }>(
            `http://localhost:3000/api/rooms/${this.currentRoom().order}/check`, { guess });
    }

    findNote(i: number) {
        const note = this.currentRoom().notes[i];
        const found = this.notesByRoom()[this.roomNumber()] ?? [];
        if (!note || found.includes(note))
            return;
        this.notesByRoom.update(n => ({ ...n, [this.roomNumber()]: [...found, note] }));
    }


    nextRoom() {
        this.roomNumber.update(n => n + 1);
    }


    reset() {
        this.roomNumber.set(1);
        this.hintsByRoom.set({});
        this.notesByRoom.set({});
        this.finished.set(false);
        this.spotlightRooms.clear(); // *** נוסף ***

    }
}