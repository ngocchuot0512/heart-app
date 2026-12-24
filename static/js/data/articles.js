// Nội dung giáo dục sức khỏe. Chỉ mang tính tham khảo; mỗi bài có nguồn từ tổ chức y tế uy tín.
export const CATEGORIES = [
  { id: "overview", label: "Tổng quan" },
  { id: "risk", label: "Yếu tố nguy cơ" },
  { id: "warning", label: "Dấu hiệu cảnh báo" },
  { id: "nutrition", label: "Dinh dưỡng" },
  { id: "activity", label: "Hoạt động thể chất" },
  { id: "prevention", label: "Phòng ngừa" },
];

const WHO_CVD = { title: "WHO – Cardiovascular diseases (CVDs)", url: "https://www.who.int/news-room/fact-sheets/detail/cardiovascular-diseases-(cvds)" };

export const ARTICLES = [
  {
    slug: "benh-tim-mach-la-gi", category: "overview", icon: "heart", tone: "", readMin: 4,
    title: "Bệnh tim mạch là gì?",
    summary: "Tổng quan về nhóm bệnh ảnh hưởng đến tim và mạch máu, và vì sao việc sàng lọc sớm có ý nghĩa.",
    body: [
      { p: ["Bệnh tim mạch là tên gọi chung của nhóm bệnh lý ảnh hưởng đến tim và hệ thống mạch máu. Theo Tổ chức Y tế Thế giới (WHO), đây là nhóm bệnh gây tử vong hàng đầu trên toàn cầu."] },
      { h: "Các nhóm bệnh thường gặp", ul: ["Bệnh mạch vành: các động mạch nuôi cơ tim bị hẹp hoặc tắc.", "Bệnh mạch máu não (đột quỵ).", "Bệnh động mạch ngoại biên.", "Bệnh van tim, bệnh cơ tim, bệnh tim bẩm sinh, rối loạn nhịp tim."] },
      { h: "Vì sao cần chú ý sớm?", p: ["Nhiều bệnh tim mạch tiến triển âm thầm trong nhiều năm, đôi khi chỉ được phát hiện khi đã có biến cố như nhồi máu cơ tim. Theo dõi các chỉ số như huyết áp, cholesterol, đường huyết và duy trì lối sống lành mạnh giúp giảm nguy cơ."] },
      { h: "Sàng lọc không phải chẩn đoán", p: ["Công cụ sàng lọc như CardioScreen chỉ giúp bạn nhận biết khi nào nên trao đổi với bác sĩ. Chẩn đoán chỉ có thể do nhân viên y tế đưa ra sau khi thăm khám và làm các xét nghiệm cần thiết."] },
    ],
    sources: [WHO_CVD],
  },
  {
    slug: "hieu-13-chi-so", category: "overview", icon: "list-checks", tone: "blue", readMin: 6,
    title: "Hiểu 13 chỉ số trong sàng lọc CardioScreen",
    summary: "Giải thích bằng ngôn ngữ đơn giản ý nghĩa của từng chỉ số mô hình sử dụng và nơi bạn có thể tìm thấy chúng.",
    body: [
      { p: ["Mô hình của CardioScreen sử dụng 13 đặc trưng, vốn xuất phát từ bộ dữ liệu nghiên cứu bệnh tim kinh điển (UCI Heart Disease). Một số chỉ số bạn tự biết, số khác cần lấy từ phiếu kết quả của cơ sở y tế."] },
      { h: "Chỉ số bạn có thể tự biết", ul: ["Tuổi và giới tính.", "Huyết áp tâm thu khi nghỉ (trestbps): số trên khi đo huyết áp, đơn vị mmHg.", "Cholesterol toàn phần (chol): xét nghiệm máu, mg/dL (hoặc mmol/L).", "Đường huyết lúc đói (fbs): xét nghiệm sau khi nhịn ăn ≥ 8 giờ.", "Loại đau ngực (cp) và đau thắt ngực khi vận động (exang): bạn mô tả cảm giác, bác sĩ phân loại."] },
      { h: "Chỉ số thường nằm trong phiếu khám chuyên khoa", ul: ["Nhịp tim tối đa (thalach): đạt được khi làm nghiệm pháp gắng sức.", "Điện tâm đồ khi nghỉ (restecg): kết luận từ điện tâm đồ.", "Oldpeak và slope: đo mức chênh và độ dốc của đoạn ST trên điện tâm đồ gắng sức.", "Ca: số mạch máu chính quan sát được khi chụp huỳnh quang có thuốc cản quang.", "Thal: kết quả xạ hình tưới máu cơ tim bằng thallium."] },
      { h: "Nếu bạn chưa có một số chỉ số?", p: ["Mô hình cần đủ cả 13 chỉ số. Nếu chưa có kết quả các xét nghiệm chuyên khoa, hãy hỏi bác sĩ hoặc cơ sở y tế đã thực hiện. Không nên tự đoán giá trị vì sẽ làm kết quả sàng lọc kém ý nghĩa."] },
    ],
    sources: [{ title: "UCI Machine Learning Repository – Heart Disease", url: "https://archive.ics.uci.edu/dataset/45/heart+disease" }, WHO_CVD],
  },
  {
    slug: "cac-yeu-to-nguy-co", category: "risk", icon: "triangle-alert", tone: "amber", readMin: 4,
    title: "Các yếu tố nguy cơ tim mạch thường gặp",
    summary: "Những yếu tố có thể thay đổi được và không thể thay đổi được ảnh hưởng đến sức khỏe tim mạch.",
    body: [
      { p: ["Yếu tố nguy cơ là đặc điểm hoặc thói quen làm tăng khả năng mắc bệnh. Có nhiều yếu tố cùng lúc thường làm nguy cơ tăng lên."] },
      { h: "Yếu tố có thể thay đổi", ul: ["Tăng huyết áp.", "Rối loạn mỡ máu (cholesterol cao).", "Đái tháo đường hoặc đường huyết cao.", "Hút thuốc lá.", "Thừa cân, béo phì.", "Ít vận động.", "Chế độ ăn nhiều muối, chất béo bão hòa, đường.", "Uống nhiều rượu bia."] },
      { h: "Yếu tố không thể thay đổi", ul: ["Tuổi tác.", "Giới tính.", "Tiền sử gia đình mắc bệnh tim mạch sớm."] },
      { h: "Làm gì tiếp theo?", p: ["Biết mình có yếu tố nguy cơ nào là bước đầu để kiểm soát chúng. Hãy kiểm tra huyết áp, mỡ máu, đường huyết định kỳ theo hướng dẫn của bác sĩ."] },
    ],
    sources: [WHO_CVD, { title: "CDC – Heart disease risk factors", url: "https://www.cdc.gov/heart-disease/risk-factors/index.html" }],
  },
  {
    slug: "huyet-ap-va-cholesterol", category: "risk", icon: "gauge", tone: "blue", readMin: 4,
    title: "Huyết áp và cholesterol: vì sao cần theo dõi",
    summary: "Hai chỉ số quan trọng thường không gây triệu chứng nhưng ảnh hưởng lớn đến mạch máu.",
    body: [
      { h: "Huyết áp", p: ["Huyết áp cao kéo dài làm tim phải làm việc nhiều hơn và làm tổn thương thành động mạch. Tăng huyết áp thường không có triệu chứng rõ ràng, vì vậy cách duy nhất để biết là đo huyết áp.", "Khi đo tại nhà: ngồi nghỉ 5 phút, không uống cà phê hay hút thuốc trước đó 30 phút, tay đặt ngang tim. Ghi lại kết quả nhiều ngày để trao đổi với bác sĩ."] },
      { h: "Cholesterol", p: ["Cholesterol là chất béo cần thiết cho cơ thể, nhưng khi một số loại (đặc biệt LDL) cao có thể tích tụ trong thành động mạch, làm hẹp lòng mạch. Xét nghiệm máu là cách duy nhất để biết nồng độ cholesterol."] },
      { h: "Ngưỡng nào là bình thường?", p: ["Ngưỡng mục tiêu phụ thuộc vào tuổi, bệnh nền và nguy cơ tổng thể của từng người, nên cần do bác sĩ đánh giá. CardioScreen không đưa ra ngưỡng chẩn đoán thay bác sĩ."] },
    ],
    sources: [{ title: "WHO – Hypertension", url: "https://www.who.int/news-room/fact-sheets/detail/hypertension" }, WHO_CVD],
  },
  {
    slug: "dau-hieu-canh-bao", category: "warning", icon: "siren", tone: "amber", readMin: 3,
    title: "Dấu hiệu cảnh báo cần đi khám hoặc cấp cứu",
    summary: "Nhận biết các triệu chứng có thể liên quan đến tim và biết khi nào cần gọi cấp cứu.",
    body: [
      { p: ["Một số dấu hiệu có thể gợi ý vấn đề về tim mạch. Không nên chờ đợi hoặc tự theo dõi tại nhà nếu triệu chứng nặng."] },
      { h: "Dấu hiệu thường gặp", ul: ["Đau, tức, nặng hoặc khó chịu ở giữa ngực, kéo dài vài phút hoặc đến rồi đi.", "Khó thở, có thể kèm hoặc không kèm đau ngực.", "Đau hoặc khó chịu lan ra vai, tay, lưng, cổ, hàm hoặc bụng trên.", "Vã mồ hôi lạnh, buồn nôn, chóng mặt, choáng váng.", "Ngất xỉu hoặc cảm giác sắp ngất."] },
      { h: "Lưu ý", p: ["Triệu chứng có thể khác nhau giữa mỗi người; phụ nữ, người lớn tuổi và người đái tháo đường có thể có biểu hiện không điển hình như mệt bất thường hoặc buồn nôn."] },
      { h: "Khi nào gọi cấp cứu?", p: ["Nếu nghi ngờ nhồi máu cơ tim hoặc đột quỵ, hãy gọi cấp cứu 115 (tại Việt Nam) ngay lập tức. Không tự lái xe đến bệnh viện nếu đang có triệu chứng nặng."] },
    ],
    sources: [{ title: "American Heart Association – Warning signs of a heart attack", url: "https://www.heart.org/en/health-topics/heart-attack/warning-signs-of-a-heart-attack" }],
  },
  {
    slug: "che-do-an-tot-cho-tim", category: "nutrition", icon: "salad", tone: "green", readMin: 4,
    title: "Chế độ ăn tốt cho tim mạch",
    summary: "Những nguyên tắc dinh dưỡng đơn giản, được WHO khuyến nghị, giúp bảo vệ tim và mạch máu.",
    body: [
      { p: ["Chế độ ăn ảnh hưởng trực tiếp đến huyết áp, mỡ máu và cân nặng. Các nguyên tắc dưới đây dựa trên khuyến nghị chung của WHO cho người trưởng thành."] },
      { h: "Nên", ul: ["Ăn ít nhất 400 g rau và trái cây mỗi ngày (khoảng 5 phần).", "Ưu tiên ngũ cốc nguyên hạt, các loại đậu, hạt.", "Chọn chất béo không bão hòa (dầu thực vật, cá, các loại hạt) thay cho mỡ động vật, bơ, dầu cọ.", "Ăn cá thường xuyên."] },
      { h: "Nên hạn chế", ul: ["Muối: dưới 5 g mỗi ngày (khoảng một muỗng cà phê), kể cả muối trong nước chấm, mì gói, đồ chế biến sẵn.", "Đường tự do: dưới 10% tổng năng lượng; nước ngọt, đồ uống có đường.", "Chất béo bão hòa và chất béo chuyển hóa (thức ăn chiên rán, đồ ăn nhanh, bánh công nghiệp)."] },
      { h: "Lưu ý", p: ["Nếu bạn có bệnh thận, đái tháo đường hoặc đang dùng thuốc, hãy hỏi bác sĩ hoặc chuyên gia dinh dưỡng trước khi thay đổi chế độ ăn đáng kể."] },
    ],
    sources: [{ title: "WHO – Healthy diet", url: "https://www.who.int/news-room/fact-sheets/detail/healthy-diet" }],
  },
  {
    slug: "van-dong-an-toan", category: "activity", icon: "footprints", tone: "green", readMin: 3,
    title: "Vận động thể chất an toàn cho tim",
    summary: "Bao nhiêu vận động là đủ, và cách bắt đầu an toàn nếu bạn lâu rồi chưa tập luyện.",
    body: [
      { p: ["Hoạt động thể chất đều đặn giúp tim khỏe hơn, hạ huyết áp, cải thiện mỡ máu và kiểm soát cân nặng."] },
      { h: "Khuyến nghị cho người trưởng thành (WHO)", ul: ["150–300 phút vận động cường độ vừa mỗi tuần (đi bộ nhanh, đạp xe nhẹ), hoặc 75–150 phút cường độ mạnh.", "Thêm bài tập tăng cường cơ bắp ít nhất 2 ngày mỗi tuần.", "Giảm thời gian ngồi liên tục; đứng dậy vận động nhẹ mỗi giờ."] },
      { h: "Bắt đầu an toàn", ul: ["Bắt đầu từ mức nhẹ, tăng dần từng tuần.", "Khởi động và thả lỏng 5–10 phút.", "Dừng lại và nghỉ nếu xuất hiện đau ngực, khó thở bất thường, chóng mặt; gọi cấp cứu nếu không thuyên giảm.", "Nếu đã có bệnh tim, tăng huyết áp, đái tháo đường hoặc từ 40 tuổi trở lên mà ít vận động, hãy hỏi bác sĩ trước khi tập cường độ cao."] },
    ],
    sources: [{ title: "WHO – Physical activity", url: "https://www.who.int/news-room/fact-sheets/detail/physical-activity" }],
  },
  {
    slug: "thuoc-la-va-ruou-bia", category: "prevention", icon: "cigarette-off", tone: "amber", readMin: 3,
    title: "Thuốc lá và rượu bia đối với tim mạch",
    summary: "Vì sao bỏ thuốc lá và hạn chế rượu bia là một trong những thay đổi có lợi nhất cho tim.",
    body: [
      { h: "Thuốc lá", p: ["Hút thuốc làm tổn thương thành mạch, thúc đẩy xơ vữa và tăng nguy cơ huyết khối. Khói thuốc thụ động cũng gây hại. Bỏ thuốc ở bất kỳ độ tuổi nào đều mang lại lợi ích, và nguy cơ tim mạch giảm dần theo thời gian sau khi bỏ.", "Nếu khó bỏ một mình, hãy hỏi nhân viên y tế về các phương pháp hỗ trợ cai thuốc."] },
      { h: "Rượu bia", p: ["Uống nhiều rượu bia làm tăng huyết áp, gây rối loạn nhịp tim và bệnh cơ tim. WHO nhấn mạnh không có mức uống rượu bia nào hoàn toàn không ảnh hưởng đến sức khỏe; càng uống ít càng tốt."] },
    ],
    sources: [{ title: "WHO – Tobacco", url: "https://www.who.int/news-room/fact-sheets/detail/tobacco" }, { title: "WHO – Alcohol", url: "https://www.who.int/news-room/fact-sheets/detail/alcohol" }],
  },
  {
    slug: "ke-hoach-phong-ngua", category: "prevention", icon: "shield-check", tone: "", readMin: 4,
    title: "Kế hoạch phòng ngừa: Life's Essential 8",
    summary: "Tám yếu tố do Hiệp hội Tim mạch Hoa Kỳ đề xuất để đo lường và cải thiện sức khỏe tim mạch.",
    body: [
      { p: ["Hiệp hội Tim mạch Hoa Kỳ (AHA) giới thiệu Life's Essential 8 – tám yếu tố giúp bạn tự đánh giá và cải thiện sức khỏe tim mạch."] },
      { h: "Tám yếu tố", ul: ["Ăn uống lành mạnh.", "Tăng cường hoạt động thể chất.", "Không sử dụng thuốc lá, nicotine.", "Ngủ đủ giấc (người trưởng thành thường cần 7–9 giờ mỗi đêm).", "Kiểm soát cân nặng.", "Kiểm soát cholesterol.", "Kiểm soát đường huyết.", "Kiểm soát huyết áp."] },
      { h: "Khám định kỳ", p: ["Hãy trao đổi với bác sĩ về tần suất kiểm tra huyết áp, mỡ máu và đường huyết phù hợp với độ tuổi và tình trạng của bạn. Lưu lại kết quả trong hồ sơ để theo dõi theo thời gian."] },
    ],
    sources: [{ title: "American Heart Association – Life's Essential 8", url: "https://www.heart.org/en/healthy-living/healthy-lifestyle/lifes-essential-8" }],
  },
];

export const catLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label || "";
