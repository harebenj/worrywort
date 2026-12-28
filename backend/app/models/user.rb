class User < ApplicationRecord
  INVITE_TTL = 7.days

  has_secure_password

  has_many :sessions, dependent: :destroy
  has_many :worries, dependent: :destroy
  has_many :appraisals, dependent: :destroy
  has_many :worry_period_sessions, dependent: :destroy
  has_many :push_subscriptions, dependent: :destroy
  has_one :worry_setting, dependent: :destroy

  normalizes :email, with: ->(email) { email.strip.downcase }

  validates :name, presence: true, length: { maximum: 120 }
  validates :email, presence: true, uniqueness: { case_sensitive: false }, format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :password, length: { minimum: 8 }, if: -> { new_record? || password.present? }

  def self.find_by_invite_token(raw_token)
    return nil if raw_token.blank?

    where.not(invite_token_digest: nil)
      .where("invite_expires_at > ?", Time.current)
      .find_by(invite_token_digest: Session.digest(raw_token))
  end

  def issue_invite!
    raw_token = SecureRandom.urlsafe_base64(32)
    update!(
      invite_token_digest: Session.digest(raw_token),
      invite_expires_at: INVITE_TTL.from_now,
      invite_accepted_at: nil
    )
    raw_token
  end

  def invite_pending?
    invite_token_digest.present? && invite_accepted_at.nil?
  end

  def settings_record
    worry_setting || create_worry_setting!
  rescue ActiveRecord::RecordNotUnique
    reload_worry_setting
  end
end
