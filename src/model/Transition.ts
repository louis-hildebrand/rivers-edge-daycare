export class Transition {
    educator_approved: boolean;
    parent_approved: boolean;
    planned_date: Date;
    source_id: number;
    destination_id: number;

    constructor(
        educator_approved: boolean,
        parent_approved: boolean,
        planned_date: Date,
        source_id: number,
        destination_id: number,
    ) {
        this.educator_approved = educator_approved;
        this.parent_approved = parent_approved;
        this.planned_date = planned_date;
        this.source_id = source_id;
        this.destination_id = destination_id;
    }
}
