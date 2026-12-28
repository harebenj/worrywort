Rails.application.routes.draw do
  # Define your application routes per the DSL in https://guides.rubyonrails.org/routing.html

  namespace :api do
    resource :session, only: [ :show, :create, :destroy ], controller: "sessions"
    resource :password, only: [ :update ], controller: "passwords"
    resources :worries, only: [ :index, :show, :create, :update, :destroy ] do
      member do
        post :suggest_sub_worries
        post :similar_worries
      end
    end
    resources :appraisals, only: [ :index, :create, :update, :destroy ] do
      member do
        post :similar_proof
      end
    end
    resources :worry_period_sessions, only: [ :index, :create, :update ]
    resource :settings, only: [ :show, :update ], controller: "settings"
    resources :push_subscriptions, only: [ :index, :create ] do
      collection do
        delete :destroy
        post :test
      end
    end
    namespace :admin do
      resources :users, only: [ :index, :create, :destroy ] do
        member do
          post :reinvite
        end
      end
    end
    get "invites/:token", to: "invites#show"
    post "invites/:token/accept", to: "invites#accept"
  end

  # Reveal health status on /up that returns 200 if the app boots with no exceptions, otherwise 500.
  # Can be used by load balancers and uptime monitors to verify that the app is live.
  get "up" => "rails/health#show", as: :rails_health_check

  # Defines the root path route ("/")
  # root "posts#index"
end
