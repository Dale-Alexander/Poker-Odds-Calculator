import { useState, useEffect } from "react";
import { Hand } from "pokersolver";
import "./Home.css";
import pokertable from "/assets/poker-table.png";
import cards from "../../data/cardData.js";
import Card from "../Card/Card";
import pokerback from "/assets/poker-backside.jpg";


const Home = () => {


    const [selectedSlot, setSelectedSlot] = useState(null);
    const totalSlots = 5 + (6 * 2);// 17 slots, 5 flop cards , 12 player cards
    const [assignedCards, setAssignedCards] = useState(Array(totalSlots).fill(null));//[null, null, null, ..., 17 times]
    const [outs, setOuts] = useState({});
    const [sidebarIndex, setSidebarIndex] = useState(0);


    useEffect(() => {
        const communityCards = assignedCards.slice(0, 5).filter(Boolean); // slots 0–4
        const holeCards = assignedCards.slice(5, 7).filter(Boolean);      // slots 5–6

        console.log("AssignedCards:", assignedCards);
        console.log("Hole cards:", holeCards.map(c => c.rank + c.suit));
        console.log("Community cards:", communityCards.map(c => c.rank + c.suit));

        if (holeCards.length === 2 && communityCards.length >= 3) {
            // convert card objects to strings like "Ah"
            const holeStr = holeCards.map(c => c.rank + c.suit);
            const communityStr = communityCards.map(c => c.rank + c.suit);
            const outsResult = calculateOuts(holeStr, communityStr);
            console.log("Calculated outsResult:", outsResult);
            setOuts(outsResult);
        } else {
            setOuts({});
            console.log("Not enough cards to calculate outs");
        }
    }, [assignedCards]);

    useEffect(() => {
        const handleKeyDown = (e) => {
          if (e.key === "ArrowRight") {
            setSidebarIndex((prev) => (prev + 1) % cards.length);
          } else if (e.key === "ArrowLeft") {
            setSidebarIndex((prev) => (prev - 1 + cards.length) % cards.length);
          } else if (e.key === "ArrowDown") {
            setSidebarIndex((prev) => (prev + 4) % cards.length);
          } else if (e.key === "ArrowUp") {
            setSidebarIndex((prev) => (prev - 4 + cards.length) % cards.length);
          } else if (e.key === "Enter") {
            const card = cards[sidebarIndex];
            const isAssigned = assignedCards.some(
              assigned => assigned && assigned.rank === card.rank && assigned.suit === card.suit
            );
      
            if (!isAssigned && selectedSlot !== null) {
              handleSidebarCardClick(card);
            }
          }
        };
      
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
      }, [sidebarIndex, selectedSlot, assignedCards]);
      



    const handleCardClick = (index) => {
        setSelectedSlot(index);
    };

    const handleSidebarCardClick = (card) => {
        if (selectedSlot !== null) {
            const updated = [...assignedCards];
            updated[selectedSlot] = card;
            setAssignedCards(updated);

            // 🔥 find the next empty slot
            const nextIndex = assignedCards.findIndex((c, i) => i > selectedSlot && c === null);//looks for the next slot(After the current one) that's empty
            // i > selectedSlot only checks slots after the selected slot(the one just filled) and c === null checks if that slot is empty
            if (nextIndex !== -1) {
                setSelectedSlot(nextIndex); // move to next empty slot(this is used for the user to navigate between cards quickly)
            } else {
                setSelectedSlot(null); // no more slots
            }
        }
    };


    const reset = () => {
        setSelectedSlot(null);
        setAssignedCards(prev => prev.map(prev => null));
        setSidebarIndex(0);
        setOuts({});

    }
    const calculateOuts = (holeCards, communityCards) => {
        const allRanks = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
        const allSuits = ['c', 'd', 'h', 's'];
        const currentCards = [...holeCards, ...communityCards];// hand + community cards
        const currentHand = Hand.solve(currentCards);
        console.log("Current Cards", currentCards, "current hand", currentHand);
        const currentRank = currentHand.rank;

        //Build full deck and remove current cards
        let fullDeck = [];
        for (const rank of allRanks) {
            for (const suit of allSuits) {
                const card = rank + suit;
                if (!currentCards.includes(card)) {
                    fullDeck.push(card);
                }
            }
        }


        let numFutureCards = 0;
        if (communityCards.length === 3) numFutureCards = 2;
        else if (communityCards.length === 4) numFutureCards = 1;
        else if (communityCards.length === 5) numFutureCards = 0;

        console.log("Full deck length:", fullDeck.length); // should be 47 on flop
        console.log("Num future cards:", numFutureCards); // should be 2 on flop

        const byHand = {};

        if (numFutureCards === 0) {
            return { totalCombos: 0, byHand: {} };
        }


        // Generate all combinations of numFutureCards from fullDeck
        const getCombinations = (arr, k) => {
            if (k === 0) return [[]];
            if (arr.length < k) return [];
            if (arr.length === k) return [arr];
            let result = [];
            for (let i = 0; i < arr.length; i++) {
                const head = arr[i];
                const tailCombos = getCombinations(arr.slice(i + 1), k - 1);
                for (const combo of tailCombos) {
                    result.push([head, ...combo]);
                }
            }
            return result;
        };

        const futureCombos = getCombinations(fullDeck, numFutureCards);//returns the list of all possible 2 card or 1 card combinations from fullDeck. Ex: [["Kh", "Qd"], ["Js", "10c"]]
        const totalCombos = futureCombos.length;
        const counts = {};/* counts = {
            "Flush": 60,
            "Straight": 120,
            "Full House": 10
          }
           */
        for (const combo of futureCombos) {
            const newHandCards = [...currentCards, ...combo];
            const newHand = Hand.solve(newHandCards);
            console.log("Checking combo:", combo, "→ new hand:", newHand.name, newHand.rank, "current rank:", currentRank);
            if (newHand.rank > currentRank) {
                console.log("Found improving hand:", newHand.name, "with combo:", combo);
                counts[newHand.name] = (counts[newHand.name] || 0) + 1; // Count the number of times the out-type appears and make sure you start from 0
            }
        }


        for (const handName in counts) {
            const count = counts[handName];
            const prob = (count / totalCombos) * 100;
            byHand[handName] = {
                probability: Number(prob.toFixed(2))
            }
        }
        return byHand; // convert back to array
    }
    return (
        <div className="container">
            <div className="main">
                <div className="table-display">
                    <img src={pokertable} />
                    <div className="flop-cards-container">
                        <div className="flop-cards">
                            {[0, 1, 2, 3, 4].map((index) => (
                                <div key={index} className={`player-slot ${selectedSlot === index ? "highlighted" : ""}`} onClick={() => setSelectedSlot(index)}>{/* User selects a flop-card either no 1,2,3,4,5 */}
                                    {assignedCards[index] ? (/* */
                                        <Card rank={assignedCards[index].rank} suit={assignedCards[index].suit} />
                                    ) : (
                                        <div className="card-back"></div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>


                    <div className="player-cards">
                        {[...Array(6)].map((_, playerIndex) => {/* This creates an array with 6 empty slots which you can map over. Used to render 6 players */
                            const slot1 = 5 + playerIndex * 2;
                            const slot2 = slot1 + 1;

                            return (
                                <div key={playerIndex} className={`player-card player-card-${playerIndex + 1}`}>
                                    <p>{playerIndex === 0 ? "You" : `Player ${playerIndex + 1}`}</p>
                                    {/* Reset button */}
                                    <div className="card-backs">
                                        {[slot1, slot2].map((slotIndex) => (/* Here you are iterating over 2 card slots,
           which represents the 2 cards for one player. Lets say slot1 is 5(so playerIndex is 0 meaning we chose Player 1) and slot2 is 6. Therefore
           Player 1 has cards no 5 and 6.[slot1, slot2] is an array of 2 items. .map()runs the function for each item, here 2 times. This means you end up with 2 divs rendered */
                                            <div key={slotIndex}
                                                className={`player-slot ${selectedSlot === slotIndex ? "highlighted" : ""}`}
                                                onClick={() => handleCardClick(slotIndex)}>{/* User selects a player card */}
                                                {assignedCards[slotIndex] ? (/* This checks checks if one of the cards in the sidebar was selected */
                                                    <Card
                                                        rank={assignedCards[slotIndex].rank}
                                                        suit={assignedCards[slotIndex].suit}
                                                    />
                                                ) : (
                                                    <div className="card-back"></div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })

  /*So what this does in the end is for each of the 6 players it calculates 2 slots per player and then it renders the player and their 2 cards */}
                    </div>
                </div>
                <div className="stats">
                    <div className="percentages-and-reset">
                        <div className="poker-probability">
                            <div className="rank-header">
                                <p>Your Outs</p>
                                <p>Probability</p>

                            </div>
                            <div className="odds-display">
                                {outs && Object.keys(outs).length > 0 ? (
                                    Object.entries(outs).map(([handType, { probability }]) => (
                                        <div key={handType} className="out-hand-type">
                                            <span className="hand-type">{handType}</span>
                                            <span className="probability">{probability}%</span>

                                        </div>
                                    ))
                                ) : (
                                    <p>No outs yet</p>
                                )}
                            </div>

                        </div>
                        <div className="reset">
                            <p onClick={reset}>Reset</p>
                        </div>
                    </div>

                </div>
            </div>
            <div className="sidebar">
                {cards.map((card, index) => {
                    const isAssigned = assignedCards.some(
                        assigned => assigned && assigned.rank === card.rank && assigned.suit === card.suit
                    );
                    return (
                        <Card
                            rank={card.rank}
                            suit={card.suit}
                            key={index}
                            onClick={() => {
                                if (!isAssigned && selectedSlot !== null) {
                                  handleSidebarCardClick(card); // assign the card to the current slot
                                  setSidebarIndex(index);       // move highlight to clicked card
                                }
                              }}
                            className={index === sidebarIndex ? "highlighted" : ""}
                            disabled={isAssigned} />

                    );
                })}
            </div>
        </div>
    );

}

export default Home;