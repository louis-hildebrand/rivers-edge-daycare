import { Section } from "./Section";

export class Transition {
    educator_approved: boolean;
    parent_approved: boolean;
    planned_date: Date;
    destination?: Section;

    constructor(educator_approved: boolean, parent_approved: boolean, planned_date: Date, destination?: Section) {
        this.educator_approved = educator_approved;
        this.parent_approved = parent_approved;
        this.planned_date = planned_date;
        this.destination = destination;
    }
}
