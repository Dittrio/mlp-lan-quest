export function Btn({ children, onClick, disabled, color = "#3a3a6a", textColor = "#a0a0ff", style = {} }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      background: disabled ? "#1a1a1a" : color, color: disabled ? "#444" : textColor,
      border: "none", borderRadius: 8, padding: "7px 0", fontSize: 12,
      cursor: disabled ? "default" : "pointer", fontWeight: 600, width: "100%", ...style
    }}>{children}</button>
  );
}
export function Sel({ label, value, onChange, options }) {
  return (
    <select value={value ?? ""}
      onChange={e => onChange(e.target.value === "" ? null : (isNaN(e.target.value) ? e.target.value : Number(e.target.value)))}
      style={{ background:"#111", border:"1px solid #444", color: value ? "#fff" : "#888", borderRadius:6, padding:"5px 8px", fontSize:12, width:"100%" }}>
      <option value="">{label}</option>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}
