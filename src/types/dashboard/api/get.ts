// Creating the type of returned data from api (GET)
export interface GETPaginationAPILayout<T> {
  count: number;
  total_pages: number;
  current_page: number;
  results: T;
}

export interface GETReservationItem {
  tracking_code: string;
  hotel_name: string;
  check_in_date: string;
  check_out_date: string;
  created_at: string;
  total_guests: number;
  cancellation_status: null | "pending" | "approved" | "rejected";
  cancellation_status_display: string | null;
  payment_status: 'paid' | 'unpaid' | 'pending' | "failed";
  price?: number | string;
  total_price?: number | string;
  amount?: number | string;
  total?: number | string;
  cost?: number | string;
  final_price?: number | string;
  paid_amount?: number | string;
  total_amount?: number | string;
  payable_amount?: number | string;
}

export interface GETPersonalProfile {
  first_name: string;
  last_name: string;
  email: string;
  national_code: string;
  image: string | null;
  postal_code: string;
  address: string;
  level: number | null;
  level_name: null | string;
  phone_number: string;
  total_purchase_formatted?: string;
  wallet?: {
    balance: number;
    balance_formatted: string;
  };
  card_numbers: {
    id: number;
    card_number: string;
    iban: string;
    account_holder_name: string;
  }[];
}

export interface GETLegalProfile {
  has_natural_profile?: boolean;
  has_juridical_profile?: boolean;
  organization_name: string;
  national_id: string;
  registeration_number: string;
  registration_number?: string;
  economical_code: string;
  phone_number: string;
  postal_code: string;
  address: string;
  email: string | null;
  image: string | null;
  status: 'checking' | 'accpeted' | 'accepted' | 'rejected';
  reject_reason: string | null;
  documents:
    | {
        id: number;
        file_url?: string;
        file?: string;
        profile?: number;
      }[]
    | null
    | string;
  card_numbers: {
    id: number;
    card_number: string;
    account_holder_name: string;
    iban: string;
  }[];
}

export interface GETUploadedDocumentItem {
  id: number;
  file: string;
  profile: number;
}

export interface GETPassengerItem {
  id: number;
  first_name: string;
  last_name: string;
  identification_code: string;
  phone_number: string;
}

export interface GETFavoriteItem {
  id: number;
  title: string;
  thumbnails: [string, string, string];
}

export interface GETHotel {
  type: 'hotel';
  id: number;
  actual_id: number;
  name: string;
  slug: string;
  city: {
    id: number;
    name: string;
    slug: string;
    image: number;
    hotels_number: number;
    show_in_homepage: boolean;
    province: string;
  };
  address: string;
  main_image: string;
  stars: number;
  residence_type: string;
  price: number;
  price_after_discount: number;
  discount_percentage: number;
  discount_date: string | null;
  rating: number;
  average_score: number;
  comment_count: number;
  reservation_count: number;
  night_count: number;
  public_tags: {
    id: number;
    title: string;
  }[];
}

export interface GETArticle {
  type: 'article';
  id: number;
  actual_id: number;
  title: string;
  slug: string;
  summary: string;
  thumbnail: string;
  published_date: string;
}

export interface GETFavoriteItemSingle {
  id: number;
  title: string;
  items: Array<GETHotel | GETArticle>;
}

export type GETCustomerClubRoomListItem =
  | {
    id: number;
    discount_type: 'room';
    code: string;
    discount_value: string;
    usage_limit: number;
    remaining_uses: number;
    required_points: number;
    user_level: number;
    created_at: string;
    expires_at: string;
    activation_rules: string;
    room: {
      id: number;
      title: string;
      hotel_name: string;
      hotel_main_image: string;
    };
  }
  | {
    id: number;
    discount_type: 'hotel';
    code: string;
    discount_value: string;
    usage_limit: number;
    remaining_uses: number;
    required_points: number;
    user_level: number;
    created_at: string;
    expires_at: string;
    activation_rules: string;
    hotel: {
      id: number;
      hotel_name: string;
      main_image: string;
    };
  };

export interface GETCustomerClubShoppingCentreListItem {
  id: number;
  shopping_center_name: string;
  shopping_center_image: string | null;
  discount_value: string;
  is_public: boolean;
  code: string;
  usage_limit: number;
  required_points: number;
  expires_at: string;
  activation_rules: string;
  user: number;
  user_level: number;
  activated_users: number[];
  users: number[];
}

export interface GETWalletBalance {
  balance: number;
}

export interface GETNotificationItem {
  id: number;
  title: string;
  message: string;
  status: 'new' | 'important';
  users: string;
  created_date_jalali: string;
  created_time: string;
  send_to_all: boolean;
  read_by: string;
  is_read: boolean;
}

export interface GETCreditCardItem {
  card_number: string;
  sheba_number: string;
  profile_type: string;
}

export interface GETUserLevelItem {
  id?: number;
  title: string;
  color: string;
  vector?: string | null;
  image?: string | null;
  icon?:
    | {
        title?: string;
        url?: string;
      }
    | string
    | null;
  upgrade_order?: number;
}

export interface GETUserPoints {
  points: number;
  daily_points?: {
    date: string;
    points?: number;
    total?: number;
    value?: number;
  }[];
}

export interface GETCustomerClubListItem {
  id: number;
  expires_at: string;
  user: string;
  discount_type: 'تخفیف مرکز خرید' | 'تخفیف اتاق';
  code: string;
  discount_value: string;
  required_points: number;
  activated_at: string;
  reward_claimed: boolean;
  related_info: {
    shopping_center_name?: string;
    room_id?: number;
    room_name?: string;
  };
}

export interface GETCanclationReason {
  cancellation_reasons: {
    id: number;
    title: string;
  }[];
}

export interface GETReservationFactor {
  reservation: {
    reserver_name: string;
    reserver_phone: string;
    tracking_code: string;
    created_at: string;
    check_in_date: string;
    check_out_date: string;
    hotel: {
      name: string;
      address: string;
    };
    rooms: {
      room_name: string;
      nights: number;
      services: string[];
      half_day_in: boolean;
      half_day_out: boolean;
    }[];
    passengers: {
      name: string;
      type: 'اصلی' | 'اضافه';
    }[];
    hotel_rules: string;
  };
}

export interface GETReservationFactorSettings {
  invoice_settings: {
    title: string;
    signature_image: string;
    contact_number_1: string;
    contact_number_2: string;
    postal_address: string;
  };
}

export interface GETLegalNotes {
  description: string;
}

export type GETUserLevels = {
  data: GETUserLevelItem[];
};

export type GETWalletPacks = [
  {
    amount_1: string;
    amount_2: string;
    amount_3: string;
    amount_4: string;
  },
];

export interface GETAdminCreditCard {
  card_number: string
  iban_number: string;
  account_holder_name: string;
}

export interface GETWalletOperations {
  page: number;
  page_size: number;
  total_pages: number;
  total_item: number;
  operations: {
    type: "withdrawal" | "wallet_increase" | "card_to_card";
    service_type: string;
    amount: number;
    date: string;
    status: 'success' | 'unsuccess';
    status_display: string;
  }[];
}

export interface GETCartToCartPageDetails {
  text: string | null;
}

export interface GETSubscriptionDetails {
  id: number;
  description: string;
}

export interface GETSubscriptionPackages {
  id: number;
  name: string;
  short_description: string;
  monthly_cost: number | string;
  color: string;
  options: {
    id: number;
    name: string;
  }[];
  upgrade_to_level: string | null;
  period_fk: string | null;
}

export interface GETCurrentSubscription {
  expiration_date: null | string;
  subscription_type: 'auto' | 'manual' | 'ارتقا' | string;
  renewal_cost: number | string | null;
  purchased_amount: number | null;
  is_expired?: boolean;
  progress: {
    current: number;
    target: number | null;
    next_level?: string;
    deadline?: string | null;
  } | null;
}

export type GETSubscriptionChart = {
  date: string;
  total: number;
}[];

export interface GETSubscriptionInvoiceItem {
  id: number;
  name?: string;
  package_name?: string;
  created_at?: string | null;
  activated_at?: string | null;
  activation_date?: string | null;
  expire_date?: string | null;
  expiration_date?: string | null;
  expires_at?: string | null;
  price?: number | string;
  amount?: number | string;
  is_approved?: boolean;
  status?:
    | 'successful'
    | 'successfull'
    | 'approved'
    | 'accepted'
    | 'paid'
    | 'confirmed'
    | 'verified'
    | 'failed'
    | 'unsucessfull'
    | 'rejected'
    | 'pending'
    | string;
  status_display?: string;
}

export type GETSubscriptionInvoices = GETPaginationAPILayout<
  GETSubscriptionInvoiceItem[]
>;

export type GETCustomerClubList = GETPaginationAPILayout<
  GETCustomerClubListItem[]
>;

export type GETCustomerClubRoomList = GETPaginationAPILayout<
  GETCustomerClubRoomListItem[]
>;

export type GETCustomerClubShoppingCentreList = GETPaginationAPILayout<
  GETCustomerClubShoppingCentreListItem[]
>;

export type GETNotifications = GETNotificationItem[];
export type GETUploadedDocuments = GETUploadedDocumentItem[];
export type GetCreditCards = GETPaginationAPILayout<GETCreditCardItem[]>;
export type GETPasssengers = GETPaginationAPILayout<GETPassengerItem[]>;
export type GETFavorites = GETFavoriteItem[];
export type GETFavoritesSingle = GETPaginationAPILayout<GETFavoriteItemSingle>;
export type GETReservation = GETPaginationAPILayout<GETReservationItem[]>;
