export default function MedicineList({ medicines = [] }) {
  return <ul className="medicines">
    {medicines?.map(med => <li key={med.id}>
      <div><strong>{med.name}</strong>{med.dosage && <span>{med.dosage}</span>}</div>
      <p>{[med.frequency, med.duration].filter(Boolean).join(" · ")}</p>
      {med.instructions && <p>{med.instructions}</p>}
    </li>)}
  </ul>;
}
