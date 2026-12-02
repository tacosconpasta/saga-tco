/** Borrador de reserva que viaja entre el formulario y el pago. */
export interface ReservationDraft {
  packageId: string
  date: string
  partySize: number
  contactName: string
  contactPhone: string
  notes?: string
}
