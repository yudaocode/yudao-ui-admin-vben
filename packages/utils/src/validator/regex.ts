/** 手机号正则表达式（中国大陆 11 位，不含区号前缀） */
const MOBILE_REGEX =
  /^1(?:[38]\d|4[014-9]|5[0-35-9]|6[25-7]|7[0-8]|9[0-35-9])\d{8}$/;
/** 身份证号正则表达式（15 位数字，或 17 位数字加末位数字 / X） */
const ID_CARD_REGEX = /^(?:\d{15}|\d{17}[\dX])$/i;
/** 邮箱正则表达式 */
const EMAIL_REGEX =
  /^[\w!#$%&'*+/=?^`{|}~-]+(?:\.[\w!#$%&'*+/=?^`{|}~-]+)*@[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?)+$/i;
/** 密码正则表达式 以字母开头，长度在6~18之间，只能包含字母、数字和下划线 */
const PASSWORD_REGEX = /^[a-z]\w{5,17}$/i;
/** 强密码 必须包含大小写字母和数字的组合，不能使用特殊字符，长度在8-10之间  */
const STRONG_PASSWORD_REGEX = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,10}$/;
const HTTP_URL_REGEX = /^https?:\/\/\S+$/i; // http、https 地址，不含空白
const MAC_REGEX = /^((([0-9a-f]{2}:){5})|(([0-9a-f]{2}-){5}))[0-9a-f]{2}$/i; // MAC 地址，用冒号或短横线分隔

export {
  EMAIL_REGEX,
  HTTP_URL_REGEX,
  ID_CARD_REGEX,
  MAC_REGEX,
  MOBILE_REGEX,
  PASSWORD_REGEX,
  STRONG_PASSWORD_REGEX,
};
