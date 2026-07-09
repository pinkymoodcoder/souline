const { json } = require("./_shared");

exports.handler = async () => {
  const now = new Date();
  const days = [2, 4, 7].map((offset, dayIndex) => {
    const date = new Date(now);
    date.setDate(now.getDate() + offset);
    const isoDate = date.toISOString().slice(0, 10);

    return {
      date: isoDate,
      label: date.toLocaleDateString("en", {
        weekday: "long",
        month: "long",
        day: "numeric",
      }),
      slots: ["10:00", "14:00", "17:30"].map((time, slotIndex) => ({
        id: `${isoDate}-${slotIndex}`,
        time,
        label: `${time} Europe/Bucharest`,
      })),
    };
  });

  return json(200, { days });
};
