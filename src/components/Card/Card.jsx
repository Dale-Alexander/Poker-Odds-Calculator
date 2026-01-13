import "./Card.css";

const Card = ({rank, suit, onClick, className, disabled}) =>{
const suits = {
    s: "♠",
    d: "♦",
    c:"♣",
    h: "♥"
}
    const color = ((suit === "h") || (suit === "d")) ? "red" : "black";
return(
    <div className = {`card ${className || ""} ${disabled ? "disabled" : ""}`} onClick = {onClick}  style={{ pointerEvents: disabled ? "none" : "auto" }}>
        <div style = {{color:color}} className  = "rank">{rank}</div>
        <div style = {{color: color}} className = "suit">{suits[suit]}</div>
    </div>
)
}
export default Card;