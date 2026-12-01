export interface SchoolUserDTO {
  email: string;
  phoneNumber?: string;
  password: string;
  name: string;
  invitationCode: string;
  accessCode: string;
  /** 推荐链接 code remembered in this browser, if any. */
  referralCode?: string;
}
